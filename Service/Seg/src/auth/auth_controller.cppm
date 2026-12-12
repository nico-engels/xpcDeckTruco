export module auth_controller;

import std;
import nes;

import app_config;
import auth_usecase;
import logger;
import service_exc;
import user_repository;

// Interface
export {
  class auth_controller final
  {
      nes::db::sqlite_conn& m_db;
      logger& m_log;

    public:
      auth_controller(nes::db::sqlite_conn&, logger&);

      nes::corojob<nes::net::http_res> do_login(const nes::net::http_req&, const nes::net::http_domain_context&);
      nes::corojob<nes::net::http_res> do_refresh(const nes::net::http_req&, const nes::net::http_domain_context&);
      nes::corojob<nes::net::http_res> do_logout(const nes::net::http_req&, const nes::net::http_domain_context&);

      nes::corojob<nes::net::http_res> do_register(const nes::net::http_req&, const nes::net::http_domain_context&);
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace nes;
using namespace nes::db;
using namespace nes::net;
using namespace nes::web;

struct login_input_schema
{
  string username;
  string pass;
};

expected<login_input_schema, http_res> validate_input_login(const http_req&, logger&);

struct refresh_input_schema
{
  uint32_t user_id;
  string refresh_token;
};

expected<refresh_input_schema, http_res> validate_refresh_login(const http_req&, logger&);

struct logout_input_schema
{
  uint32_t user_id;
};

expected<logout_input_schema, http_res> validate_input_logout(const http_req&, logger&);

struct register_input_schema
{
  string creator_username;
  string username;
  string email;
  string pass;
};

expected<register_input_schema, http_res> validate_input_register(const http_req&, logger&);

// auth_controller
auth_controller::auth_controller(sqlite_conn& db, logger& log)
  : m_db { db }
  , m_log { log }
{

}

corojob<http_res> auth_controller::do_login(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## auth_controller::do_login");

    const auto validate_result = validate_input_login(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [username, pass] = validate_result.value();

    sqlite_user_repository repo(m_db, m_log);
    auth_usecase usecase(repo, m_log);

    try {
      const auto result = co_await usecase.login(username, pass);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("tokenType", result.token_type),
            json("accessToken", result.access_token),
            json("refreshToken", result.refresh_token),
            json("expiresIn", format("{:%FT%TZ}", result.expires_in)),
          }),
        }).str() }
      };

    } catch (const auth_exc& e) {
      m_log.error(format("auth_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "login error")
          })
        }).str() }
      };
    }
}

corojob<http_res> auth_controller::do_refresh(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## auth_controller::do_refresh");

    const auto validate_result = validate_refresh_login(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [user_id, refresh_token] = validate_result.value();

    sqlite_user_repository repo(m_db, m_log);
    auth_usecase usecase(repo, m_log);

    try {
      const auto result = co_await usecase.refresh(user_id, refresh_token);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("tokenType", result.token_type),
            json("accessToken", result.access_token),
            json("expiresIn", format("{:%FT%TZ}", result.expires_in)),
          }),
        }).str() }
      };

    } catch (const auth_exc& e) {
      m_log.error(format("auth_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "refresh login error")
          })
        }).str() }
      };
    }
}

corojob<http_res> auth_controller::do_logout(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## auth_controller::do_logout");

    const auto validate_result = validate_input_logout(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [user_id] = validate_result.value();

    sqlite_user_repository repo(m_db, m_log);
    auth_usecase usecase(repo, m_log);

    try {
      co_await usecase.logout(user_id);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success")
        }).str() }
      };

    } catch (const auth_exc& e) {
      m_log.error(format("auth_logout exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "logout error")
          })
        }).str() }
      };
    }
}

corojob<http_res> auth_controller::do_register(const http_req& req, const http_domain_context& ctx)
{
    m_log.info("## auth_controller::do_register");

    const auto validate_result = validate_input_register(req, m_log);

    if (!validate_result)
      co_return validate_result.error();

    const auto [creator_username, username, email, pass] = validate_result.value();

    sqlite_user_repository repo(m_db, m_log);
    auth_usecase usecase(repo, m_log);

    try {
      const auto [user_id] = co_await usecase.register_user(creator_username, username, email, pass);

      co_return http_res {
        http_status::Ok,
        { .body = json({
          json("status", "success"),
          json("data", {
            json("userId", static_cast<int>(user_id)),
            json("username", username),
          }),
        }).str() }
      };

    } catch (const auth_pass_size& e) {

      co_return http_res {
        http_status::BadRequest,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", e.what())
          })
        }).str() }
      };

    } catch (const auth_exc& e) {
      m_log.error(format("auth_exc exception '{}'", e.what()));
      co_return http_res {
        http_status::Forbidden,
        { .body = json({
          json("status", "error"),
          json("data", {
            json("message", "register error")
          })
        }).str() }
      };
    }
}
// /auth_controller

expected<login_input_schema, http_res> validate_input_login(const http_req& req, logger& log)
try {
    const auto json_body = parse_json(bin_to_strv(req.body()));
    const auto username = json_body.extract_path_value<string>("$.username").value();
    const auto pass = json_body.extract_path_value<string>("$.pass").value();

    if (username.empty() || pass.empty() || json_body.keys_size() != 2)
      throw runtime_error { "invalid input!" };

    return login_input_schema {
      .username = username,
      .pass = pass,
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

expected<refresh_input_schema, http_res> validate_refresh_login(const http_req& req, logger& log)
try {
    const auto json_body = parse_json(bin_to_strv(req.body()));
    const auto refresh = json_body.extract_path_value<string>("$.refreshToken").value();
    const auto auth = req.header_param("Authorization").value();
    const auto jwt_token_str = auth.starts_with("Bearer ") ? auth.substr(7) : string {};

    if (refresh.empty() || json_body.keys_size() != 1 || jwt_token_str.empty())
      throw runtime_error { "invalid input!" };

    const auto jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    const auto user_id = jwt_token.extract_path_value<uint32_t>("$.userId").value();

    return refresh_input_schema {
      .user_id = user_id,
      .refresh_token = refresh,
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

expected<logout_input_schema, http_res> validate_input_logout(const http_req& req, logger& log)
try {
    const auto auth = req.header_param("Authorization").value();
    const auto jwt_token_str = auth.starts_with("Bearer ") ? auth.substr(7) : string {};

    if (!req.body().empty() || jwt_token_str.empty())
      throw runtime_error { "invalid input!" };

    const auto jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    const auto user_id = jwt_token.extract_path_value<uint32_t>("$.userId").value();

    return logout_input_schema {
      .user_id = user_id,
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

expected<register_input_schema, http_res> validate_input_register(const http_req& req, logger& log)
try {
    const auto json_body = parse_json(bin_to_strv(req.body()));
    const auto email = json_body.extract_path_value<string>("$.email").value();
    const auto pass = json_body.extract_path_value<string>("$.pass").value();

    const auto auth = req.header_param("Authorization").value();
    const auto jwt_token_str = auth.starts_with("Bearer ") ? auth.substr(7) : string {};

    if (email.empty() || pass.empty() || jwt_token_str.empty())
      throw runtime_error { "invalid input" };

    auto opt_username = json_body.extract_path_value<string>("$.username");
    if (!opt_username)
    {
      const auto pos = email.find('@');
      if (pos == string::npos)
        throw runtime_error { "cannot deduce username by email" };

      opt_username = email.substr(0, pos);
    }

    if (opt_username->empty())
      throw runtime_error { "invalid input!" };

    const auto jwt_token = jwt_decode(jwt_token_str, app_config::token_jwt_sig);
    const auto username = jwt_token.extract_path_value<string>("$.username").value();
    const system_clock::time_point expiration(
      seconds(jwt_token.extract_path_value<int>("$.exp").value())
    );

    if (expiration < system_clock::now())
      throw runtime_error { "expired jwt token" };

    return register_input_schema {
      .creator_username = username,
      .username = *opt_username,
      .email = email,
      .pass = pass,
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