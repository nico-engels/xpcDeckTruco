export module auth_usecase;

import std;
import nes;

import app_config;
import logger;
import service_exc;
import user_repository;

// Interface
export {
  struct login_result final
  {
    std::string username;
    std::string token_type;
    std::string access_token;
    std::string refresh_token;
    std::chrono::system_clock::time_point expires_in;
  };

  struct refresh_result final
  {
    std::string token_type;
    std::string access_token;
    std::chrono::system_clock::time_point expires_in;
  };

  struct register_result final
  {
    std::uint32_t user_id;
  };

  class auth_usecase final
  {
    user_repository& m_user_repo;
    logger& m_log;

  public:
    auth_usecase(user_repository&, logger&);

    nes::corojob<login_result> login(std::string_view, std::string_view);
    nes::corojob<refresh_result> refresh(std::uint32_t, std::string_view);
    nes::corojob<void> logout(std::uint32_t);
    nes::corojob<register_result> register_user(std::string_view, std::string_view, std::string_view, std::string_view);
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace std::chrono_literals;
using namespace nes;
using namespace nes::web;

auth_usecase::auth_usecase(user_repository& user_repo, logger& log)
  : m_user_repo { user_repo }
  , m_log { log }
{

}

corojob<login_result> auth_usecase::login(string_view username, string_view pass)
{
    m_log.info(format("Attempt login user '{}'", username));

    const auto user = co_await m_user_repo.get_by_username(username);
    if (!user)
      throw auth_exc { "user not found" };

    const auto hashed_salty_pass = to_base64(hash_string_salt_hmac(pass, user->salt));

    if (user->password != hashed_salty_pass)
      throw auth_exc { "wrong password" };

    const auto issued_at = system_clock::now();
    const auto expires_in = issued_at + app_config::token_duration;

    const auto jwt_payload = json({
      json("userId", static_cast<int>(user->id)),
      json("username", username),
      json("iat", static_cast<int>(duration_cast<seconds>(issued_at.time_since_epoch()).count())),
      json("exp", static_cast<int>(duration_cast<seconds>(expires_in.time_since_epoch()).count()))
    });

    const auto jwt = jwt_encode(jwt_payload, app_config::token_jwt_sig);

    const auto refresh_token = to_base64(generate_random_bytes(6), false, false);

    co_await m_user_repo.update_last_login(user->id, refresh_token, issued_at);

    m_log.info(format("Login ok - expire in '{:%FT%TZ}'", expires_in));

    co_return login_result {
      .username = string { username },
      .token_type = "Bearer",
      .access_token = jwt,
      .refresh_token = refresh_token,
      .expires_in = expires_in,
    };
}

corojob<refresh_result> auth_usecase::refresh(uint32_t user_id, string_view refresh_token)
{
    m_log.info(format("Attempt refresh user '{}'", user_id));

    const auto user = co_await m_user_repo.get_by_id(user_id);
    if (!user)
      throw auth_exc { "user not found" };

    if (user->last_refresh_token.value_or("-") != refresh_token || !user->last_login)
      throw auth_exc { "invalid refresh token" };

    if (system_clock::now() - user->last_login.value() > app_config::refresh_token_duration)
      throw auth_exc { "Expired refresh token" };

    m_log.info(format("Refresh user '{}'", user->username));

    const auto issued_at = system_clock::now();
    const auto expires_in = issued_at + app_config::token_duration;

    const auto jwt_payload = json({
      json("userId", to_string(user->id)),
      json("username", user->username),
      json("iat", static_cast<int>(duration_cast<seconds>(issued_at.time_since_epoch()).count())),
      json("exp", static_cast<int>(duration_cast<seconds>(expires_in.time_since_epoch()).count()))
    });

    const auto jwt = jwt_encode(jwt_payload, app_config::token_jwt_sig);

    co_await m_user_repo.update_last_login(user->id, refresh_token, issued_at);

    m_log.info(format("Refresh ok - expire in '{:%FT%TZ}'", expires_in));

    co_return refresh_result {
      .token_type = "Bearer",
      .access_token = jwt,
      .expires_in = expires_in,
    };
}

corojob<void> auth_usecase::logout(uint32_t user_id)
{
    m_log.info(format("Attempt logout user '{}'", user_id));

    const auto user = co_await m_user_repo.get_by_id(user_id);
    if (!user)
      throw auth_exc { "user not found" };

    if (!user->last_refresh_token || user->last_refresh_token->empty()) {
      m_log.info(format("logout user '{}' is already logouted out", user->username));
      co_return;
    }

    co_await m_user_repo.update_last_login(user->id, nullopt, system_clock::now());

    m_log.info(format("logout user '{}'", user->username));

    co_return;
}

corojob<register_result>
auth_usecase::register_user(string_view creator_username, string_view username, string_view email, string_view pass)
{
    m_log.info(format("Attempt create user '{}'", username));

    if (creator_username != app_config::creator_user)
      throw auth_exc { "this user cannot create others" };

    if (pass.size() < 6)
      throw auth_pass_size { "Password have to be 6 caracters or more" };

    const auto duplicate_username = co_await m_user_repo.get_by_username(username);
    if (duplicate_username)
      throw auth_exc { "user {} already exists", username };

    const auto duplicate_email = co_await m_user_repo.get_by_email(email);
    if (duplicate_email)
      throw auth_exc { "email {} already exists", email };

    const auto salt = to_base64(generate_random_bytes(random_integer(6, 12)));
    const auto hashed_salty_pass = to_base64(hash_string_salt_hmac(pass, salt));

    const auto new_user = co_await m_user_repo.create(username, email, hashed_salty_pass, salt);

    m_log.info(format("created user '{}'", username));

    co_return register_result {
      .user_id = new_user.id,
    };
}