export module routes;

import nes;
import std;

import app_config;
import auth_controller;
import logger;
import pre_game_controller;
import truco_rest_service;

// Interface
export {
  void configure_app_routes(nes::net::http_serv&);
}

// Implementation
using namespace std;
using namespace nes;
using namespace nes::db;
using namespace nes::net;
using namespace nes::web;

void configure_default_app_routes(http_serv&);
void configure_auth_routes(http_serv&, sqlite_conn&);
void configure_pre_game_routes(http_serv&, sqlite_conn&);
void configure_api_gateway_routes(http_serv&);

void configure_app_routes(http_serv& app)
{
    static sqlite_conn db(app_config::db_connection_string);

    configure_auth_routes(app, db);
    configure_pre_game_routes(app, db);

    configure_api_gateway_routes(app);

    configure_default_app_routes(app);
}

void configure_auth_routes(http_serv& app, sqlite_conn& db)
{
    app.route_async(http_method_route::POST, "/auth/login",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        auth_controller controller(db, log);
        co_return co_await controller.do_login(req, ctx);
      }
    );

    app.route_async(http_method_route::POST, "/auth/refresh",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        auth_controller controller(db, log);
        co_return co_await controller.do_refresh(req, ctx);
      }
    );

    app.route_async(http_method_route::DELETE, "/auth/logout",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        auth_controller controller(db, log);
        co_return co_await controller.do_logout(req, ctx);
      }
    );

    app.route_async(http_method_route::POST, "/auth/register",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        auth_controller controller(db, log);
        co_return co_await controller.do_register(req, ctx);
      }
    );
}

void configure_pre_game_routes(http_serv& app, sqlite_conn& db)
{
    app.route_async(http_method_route::POST, "/auth/pre-game/new",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        pre_game_controller controller(db, log);
        co_return co_await controller.do_new(req, ctx);
      }
    );

    app.route_async(http_method_route::GET, "/auth/pre-game/list",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        pre_game_controller controller(db, log);
        co_return co_await controller.do_list(req, ctx);
      }
    );

    app.route_async(http_method_route::POST, "/auth/pre-game/consume",
      [&db](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        pre_game_controller controller(db, log);
        co_return co_await controller.do_consume(req, ctx);
      }
    );
}

void configure_api_gateway_routes(http_serv& app)
{
    // games
    app.route_async(http_method_route::GET, "/game/info/:game_id",
      [](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        log.info(format("Begin gateway {}", req.uri_path()));

        try {
          truco_rest_service api_service(log);

          const auto res = co_await api_service.async_proxy(req);

          log.info(format("End gateway {} - {}", req.uri_path(), res.status_str()));
          co_return res;
        } catch (const exception& e) {
          log.error(format("End gateway error {} - 500\n{}", req.uri_path(), e.what()));

          co_return http_res {
            http_status::InternalServerError,
            { .body = json({
              json("status", "error"),
              json("data", {
                json("message", "downstream error")
              })
            }).str() }
          };
        }
      }
    );

    // round
    app.route_async(http_method_route::GET, "/round/last/:game_id",
      [](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        log.info(format("Begin gateway {}", req.uri_path()));

        try {
          truco_rest_service api_service(log);

          const auto res = co_await api_service.async_proxy(req);

          log.info(format("End gateway {} - {}", req.uri_path(), res.status_str()));
          co_return res;
        } catch (const exception& e) {
          log.error(format("End gateway error {} - 500\n{}", req.uri_path(), e.what()));

          co_return http_res {
            http_status::InternalServerError,
            { .body = json({
              json("status", "error"),
              json("data", {
                json("message", "downstream error")
              })
            }).str() }
          };
        }
      }
    );

    app.route_async(http_method_route::POST, "/round/end",
      [](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        log.info(format("Begin gateway {}", req.uri_path()));

        try {
          truco_rest_service api_service(log);

          const auto res = co_await api_service.async_proxy(req);

          log.info(format("End gateway {} - {}", req.uri_path(), res.status_str()));
          co_return res;
        } catch (const exception& e) {
          log.error(format("End gateway error {} - 500\n{}", req.uri_path(), e.what()));

          co_return http_res {
            http_status::InternalServerError,
            { .body = json({
              json("status", "error"),
              json("data", {
                json("message", "downstream error")
              })
            }).str() }
          };
        }
      }
    );

    // turn
    app.route_async(http_method_route::GET, "/turn/check/:round_id",
      [](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        log.info(format("Begin gateway {}", req.uri_path()));

        try {
          truco_rest_service api_service(log);

          const auto res = co_await api_service.async_proxy(req);

          log.info(format("End gateway {} - {}", req.uri_path(), res.status_str()));
          co_return res;
        } catch (const exception& e) {
          log.error(format("End gateway error {} - 500\n{}", req.uri_path(), e.what()));

          co_return http_res {
            http_status::InternalServerError,
            { .body = json({
              json("status", "error"),
              json("data", {
                json("message", "downstream error")
              })
            }).str() }
          };
        }
      }
    );

    app.route_async(http_method_route::POST, "/turn/play",
      [](const http_req& req, const http_domain_context& ctx) -> corojob<http_res> {
        request_logger log(ctx.server_params().at("request-id"));
        log.info(format("Begin gateway {}", req.uri_path()));

        try {
          truco_rest_service api_service(log);

          const auto res = co_await api_service.async_proxy(req);

          log.info(format("End gateway {} - {}", req.uri_path(), res.status_str()));
          co_return res;
        } catch (const exception& e) {
          log.error(format("End gateway error {} - 500\n{}", req.uri_path(), e.what()));

          co_return http_res {
            http_status::InternalServerError,
            { .body = json({
              json("status", "error"),
              json("data", {
                json("message", "downstream error")
              })
            }).str() }
          };
        }
      }
    );
}

void configure_default_app_routes(http_serv& app)
{
    app.route(http_method_route::POST, "/exit", [&app](const http_req& req, const http_domain_context& ctx) {

      const auto app_exit_token = req.header_param("x-app-exit-token");
      if (app_exit_token.value_or("") == "abc123")
      {
        request_logger log(ctx.server_params().at("request-id"));
        log.info("Request to shutdown the server");

        app.request_stop();

        return http_res {
          http_status::Ok,
          { .body = json({
              json("status", "success"),
              json("data", {
                json("message", "requested to server shut down")
              })
            }).str() }
        };
      }

      return http_res {
        http_status::Forbidden,
        { .body = json({
            json("status", "error"),
            json("data", {
              json("message", "you do not have permission")
            })
          }).str() }
      };
    });

    app.route(http_method_route::ANY, "*", [](const http_req& req, const http_domain_context& ctx) {
      request_logger log(ctx.server_params().at("request-id"));
      log.warn(format("route {} - '{}' not handled!", req.method_str(), req.uri_str()));

      return http_res {
        http_status::NotFound,
        { .body = json({
            json("status", "error"),
            json("data", {
              json("message", "not found")
            })
          }).str() }
      };
    });
}