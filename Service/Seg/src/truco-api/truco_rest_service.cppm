export module truco_rest_service;

import std;
import nes;

import app_config;
import logger;
import service_exc;

// Interface
export {
  struct new_game_rest_result final
  {
    std::uint32_t game_id;
  };

  class truco_rest_service final
  {
    logger& m_log;

  public:
    truco_rest_service(logger&);

    nes::corojob<new_game_rest_result> new_game(std::string_view, std::string_view);

    nes::corojob<nes::net::http_res> async_proxy(const nes::net::http_req);
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace nes;
using namespace nes::net;
using namespace nes::web;


truco_rest_service::truco_rest_service(logger& log)
  : m_log { log }
{

}


corojob<new_game_rest_result> truco_rest_service::new_game(string_view player1, string_view player2)
try {
    m_log.info("api-truco new game call");

    http_nav client(app_config::truco_api_rest_host, app_config::truco_api_rest_port);

    const http_req req(http_method::POST, "/game/new", {
      .headers = {
        { "username", string { player1 }},
        { "request-id", m_log.get_additional_data("request-id").value() }
      },
      .body = {
        json("opponentUsername", player2).str()
      }
    });

    const auto res = co_await client.async_request(req);

    const auto res_json = parse_json(bin_to_strv(res.body()));

    co_return new_game_rest_result {
      .game_id = res_json.extract_path_value<uint32_t>("$.data.id").value()
    };

} catch (const exception& e) {
    m_log.error(format("api-truco new game error '{}'", e.what()));

    throw microservice_exc { "api-truco new game error" };
}

corojob<http_res> truco_rest_service::async_proxy(const http_req req)
{
    http_nav client(app_config::truco_api_rest_host, app_config::truco_api_rest_port);

    const auto authorization = req.header_param("Authorization").value_or(string {});
    const auto jwt_token_str = authorization.starts_with("Bearer ") ? authorization.substr(7) : string {};

    if (jwt_token_str.empty())
    {
      m_log.error("no token provided");
      co_return http_res { http_status::Forbidden };
    }

    json jwt_token;
    try {
      jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    } catch (const web_exc&) {
      m_log.error("invalid token provided");
      co_return http_res { http_status::Forbidden };
    }

    const system_clock::time_point expiration(
      seconds(jwt_token.extract_path_value<int>("$.exp").value())
    );

    if (expiration < system_clock::now())
    {
      m_log.error("expired token provided");
      co_return http_res { http_status::Forbidden };
    }

    const auto user_id = jwt_token.extract_path_value<uint32_t>("$.userId").value();
    const auto username = jwt_token.extract_path_value<string>("$.username").value();
    const auto opt_game_id = jwt_token.extract_path_value<uint32_t>("$.gameId");

    vector<http_header_param> headers({
      { "user-id", to_string(user_id) },
      { "username", username },
      { "request-id", m_log.get_additional_data("request-id").value() }
    });

    if (opt_game_id)
      headers.push_back({ "game-id", to_string(opt_game_id.value()) });

    http_req req_api(req.method(), req.uri_str(), {
      .headers = move(headers),
      .body = req.body(),
    });

    const auto res = co_await client.async_request(req_api);

    co_return http_res {
      res.status(),
      {
        .body = res.body(),
      }
    };
}