export module pre_game_controller;

import std;
import nes;

import app_config;
import logger;
import pre_game_repository;
import pre_game_usecase;
import service_exc;
import truco_rest_service;
import user_repository;

// Interface
export {
  class pre_game_controller final
  {
      nes::db::sqlite_conn& m_db;
      logger& m_log;

    public:
      pre_game_controller(nes::db::sqlite_conn&, logger&);

      nes::corojob<nes::net::http_res> do_new(const nes::net::http_req&, const nes::net::http_domain_context&);
      nes::corojob<nes::net::http_res> do_list(const nes::net::http_req&, const nes::net::http_domain_context&);
      nes::corojob<nes::net::http_res> do_consume(const nes::net::http_req&, const nes::net::http_domain_context&);
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace nes;
using namespace nes::db;
using namespace nes::net;
using namespace nes::web;

struct new_input_schema
{
  string username;
  string player1_username;
  string player2_username;
};

expected<new_input_schema, http_res> validate_input_new(const http_req&, logger&);

struct list_input_schema
{
  string username;
};

expected<list_input_schema, http_res> validate_input_list(const http_req&, logger&);

struct consume_input_schema
{
  string player_link;
  string device_id;
};

expected<consume_input_schema, http_res> validate_input_consume(const http_req&, logger&);

// pre_game_controller
pre_game_controller::pre_game_controller(sqlite_conn& db, logger& log)
  : m_db { db }
  , m_log { log }
{

}

corojob<http_res> pre_game_controller::do_new(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## pre_game_controller::do_new");

    const auto validate_result = validate_input_new(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [username, player1, player2] = validate_result.value();

    sqlite_pre_game_repository repo(m_db, m_log);
    sqlite_user_repository user_repo(m_db, m_log);
    truco_rest_service rest_api(m_log);
    pre_game_usecase usecase(repo, user_repo, rest_api, m_log);

    try {
      const auto result = co_await usecase.new_game(username, player1, player2);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("gameId", static_cast<int>(result.game_id)),
            json("player1Link", result.player1_link),
            json("player2Link", result.player2_link),
          }),
        }).str() }
      };

    } catch (const pre_game_exc& e) {
      m_log.error(format("pre_game_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "new pre-game error")
          })
        }).str() }
      };

    } catch (const microservice_exc& e) {
      m_log.error(format("microservice_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::InternalServerError,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "new pre-game error")
          })
        }).str() }
      };
    }
}

corojob<http_res> pre_game_controller::do_list(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## pre_game_controller::do_list");

    const auto validate_result = validate_input_list(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [username] = validate_result.value();

    sqlite_pre_game_repository repo(m_db, m_log);
    sqlite_user_repository user_repo(m_db, m_log);
    truco_rest_service rest_api(m_log);
    pre_game_usecase usecase(repo, user_repo, rest_api, m_log);

    try {
      const auto result = co_await usecase.list_games(username);

      json pre_games_array_json(json_values::array, {});
      for (const auto& r : result.pre_game_list)
        pre_games_array_json.push_back(json({
          json("id", static_cast<int>(r.pre_game_id)),
          json("player1", r.player1),
          json("player1Link", r.player1_link),
          json("player2", r.player2),
          json("player2Link", r.player2_link),
          json("gameId", static_cast<int>(r.game_id)),
        }));

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("preGamesCount", static_cast<int>(result.pre_game_list.size())),
            json("preGames", json_values::array, move(pre_games_array_json)),
          }),
        }).str() }
      };

    } catch (const pre_game_exc& e) {
      m_log.error(format("pre_game_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "new pre-game error")
          })
        }).str() }
      };

    } catch (const microservice_exc& e) {
      m_log.error(format("microservice_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::InternalServerError,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "new pre-game error")
          })
        }).str() }
      };
    }
}

corojob<http_res> pre_game_controller::do_consume(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## pre_game_controller::do_consume");

    const auto validate_result = validate_input_consume(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [player_link, device_id] = validate_result.value();

    sqlite_pre_game_repository repo(m_db, m_log);
    sqlite_user_repository user_repo(m_db, m_log);
    truco_rest_service rest_api(m_log);
    pre_game_usecase usecase(repo, user_repo, rest_api, m_log);

    try {
      const auto result = co_await usecase.consume_link(player_link, device_id);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("gameId", static_cast<int>(result.game_id)),
            json("player1", result.player1),
            json("player2", result.player2),
            json("tokenType", result.token_type),
            json("accessToken", result.access_token),
            json("refreshToken", result.refresh_token),
            json("expiresIn", format("{:%FT%TZ}", result.expires_in)),
          }),
        }).str() }
      };

    } catch (const pre_game_exc& e) {
      m_log.error(format("pre_game_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "consume pre-game error")
          })
        }).str() }
      };
    }
}

// /pre_game_controller

expected<new_input_schema, http_res> validate_input_new(const http_req& req, logger& log)
try {
    const auto json_body = parse_json(bin_to_strv(req.body()));
    const auto player1 = json_body.extract_path_value<string>("$.player1username").value();
    const auto player2 = json_body.extract_path_value<string>("$.player2username").value();
    const auto auth = req.header_param("Authorization").value();
    const auto jwt_token_str = auth.starts_with("Bearer ") ? auth.substr(7) : string {};

    if (player1.empty() || player2.empty() || json_body.keys_size() != 2 || jwt_token_str.empty())
      throw runtime_error { "invalid input!" };

    const auto jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    const auto username = jwt_token.extract_path_value<string>("$.username").value();

    const system_clock::time_point expiration(
      seconds(jwt_token.extract_path_value<int>("$.exp").value())
    );

    if (expiration < system_clock::now())
      throw runtime_error { "expired jwt token" };

    return new_input_schema {
      .username = username,
      .player1_username = player1,
      .player2_username = player2,
    };

} catch (const exception& e) {
    log.error(format("invalid body request\n'{}'", e.what()));

    return unexpected(http_res {
      http_status::BadRequest,
      { .body = json({
        json("status", "error"),
        json("data", {
          json("message", "payload schema invalid")
        })
      }).str() }
    });
}

expected<list_input_schema, http_res> validate_input_list(const http_req& req, logger& log)
try {
    const auto auth = req.header_param("Authorization").value();
    const auto jwt_token_str = auth.starts_with("Bearer ") ? auth.substr(7) : string {};

    if (!req.body().empty() || jwt_token_str.empty())
      throw runtime_error { "invalid input!" };

    const auto jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    const auto username = jwt_token.extract_path_value<string>("$.username").value();

    const system_clock::time_point expiration(
      seconds(jwt_token.extract_path_value<int>("$.exp").value())
    );

    if (expiration < system_clock::now())
      throw runtime_error { "expired jwt token" };

    return list_input_schema {
      .username = username,
    };

} catch (const exception& e) {
    log.error(format("invalid body request\n'{}'", e.what()));

    return unexpected(http_res {
      http_status::BadRequest,
      { .body = json({
        json("status", "error"),
        json("data", {
          json("message", "payload schema invalid")
        })
      }).str() }
    });
}

expected<consume_input_schema, http_res> validate_input_consume(const http_req& req, logger& log)
try {
    const auto json_body = parse_json(bin_to_strv(req.body()));
    const auto player_link = json_body.extract_path_value<string>("$.playerLink").value();
    const auto device_id = json_body.extract_path_value<string>("$.deviceId").value();

    if (player_link.empty() || device_id.empty() || json_body.keys_size() != 2)
      throw runtime_error { "invalid input!" };

    return consume_input_schema {
      .player_link = player_link,
      .device_id = device_id,
    };

} catch (const exception& e) {
    log.error(format("invalid body request\n'{}'", e.what()));

    return unexpected(http_res {
      http_status::BadRequest,
      { .body = json({
        json("status", "error"),
        json("data", {
          json("message", "payload schema invalid")
        })
      }).str() }
    });
}