import nes;
import std;

import app_config;
import routes;

using namespace std;
using namespace std::chrono;
using namespace nes;
using namespace nes::net;

uthread make_server_thread(http_serv&);
uthread make_user_io_thread();

int main()
{
    seed_crypto_util_engine(system_clock::now().time_since_epoch().count());

    http_serv app({
      .https = {{ app_config::port, app_config::pub_cert, app_config::priv_cert }},
    });

    app.default_resp_content_type(http_content_type::app_json);

    configure_app_routes(app);

    println("*[main] starting server on port {}", app_config::port);

    uthread serv_thr = make_server_thread(app);
    uthread user_io_thr = make_user_io_thread();

    println("*[main] server listing. Enter q to exit");

    while (!user_io_thr.finished() && !serv_thr.finished())
      this_thread::sleep_for(app_config::polling_threads_duration);

    if (!serv_thr.finished())
    {
      println("*[main] send request to http serv to shut down");
      serv_thr.request_stop();
    }

    if (!user_io_thr.finished())
    {
      println("*[main] send request to console io thread to shut down");
      user_io_thr.request_stop();
    }

    while (!serv_thr.finished())
    {
      this_thread::sleep_for(app_config::polling_threads_duration);
      println("**[main] waiting server thread");
    }

    while (!user_io_thr.finished())
    {
      this_thread::sleep_for(app_config::polling_threads_duration);
      println("**[main] waiting user console io thread");
    }

    println("*[main] closing... bye");
}

uthread make_server_thread(http_serv& app)
{
    return [&app](stop_token st) {
      while (!st.stop_requested())
      {
        const auto handled_event = app.handle_loop();
        if (handled_event != handle_loop_progress::yes)
          this_thread::sleep_for(app_config::polling_run_loop_idle_duration);

        if (!app.listening())
        {
          println("*[server_thread] stopping server by http request");
          break;
        }

        for (auto err: app.peek_errors()) try {
          if (err)
            rethrow_exception(err);
        } catch (const socket_disconnected&) {
          // ignore
        } catch (const nes_exc& e) {
          const string_view what = e.what();

          if (!what.ends_with("expired while expecting the deliminator! Received 0 bytes!"))
            println("*[server_thread] error '{}'\nbt: {}", what, e.backtrace());

        } catch (const exception& e) {
          println("*[server_thread] error '{}'", e.what());
        }
      }

      println("*[server_thread] gracefully server shutdown... emptying queues...");
      if (app.listening())
        app.request_stop();

      for (auto prog = app.handle_loop(); prog != handle_loop_progress::no; prog = app.handle_loop())
        if (prog == handle_loop_progress::waiting)
          this_thread::sleep_for(app_config::polling_run_loop_idle_duration);

      println("*[server_thread] empty queue ok!");
    };
}

uthread make_user_io_thread()
{
    return [](stop_token st) {
      string option;
      while (!st.stop_requested())
      {
        if (has_data_stdin() && cin >> option && option == "q")
        {
          println("*[user_io_thread] stopping server by user input");
          break;
        }
        this_thread::sleep_for(app_config::polling_threads_duration);
      };
    };
}