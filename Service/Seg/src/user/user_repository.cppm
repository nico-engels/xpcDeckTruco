export module user_repository;

import std;
import nes;

import logger;

// Interface
export {
  struct user_data
  {
    std::uint32_t id;
    std::string username;
    std::string email;
    std::string password;
    std::string salt;
    std::optional<std::string> last_refresh_token;
    std::optional<std::chrono::system_clock::time_point> last_login;
  };

  class user_repository
  {
  public:
    virtual ~user_repository() = default;

    virtual nes::corojob<user_data>
    create(std::string_view, std::string_view, std::string_view, std::string_view) = 0;

    virtual nes::corojob<std::optional<user_data>> get_by_username(std::string_view) = 0;
    virtual nes::corojob<std::optional<user_data>> get_by_email(std::string_view) = 0;
    virtual nes::corojob<std::optional<user_data>> get_by_id(std::uint32_t) = 0;
    virtual nes::corojob<void>
    update_last_login(std::uint32_t, std::optional<std::string_view>, std::chrono::system_clock::time_point) = 0;
  };

  class sqlite_user_repository final: public user_repository
  {
    nes::db::sqlite_conn& m_db;
    logger& m_log;

  public:
    sqlite_user_repository(nes::db::sqlite_conn&, logger&);

    nes::corojob<user_data>
    create(std::string_view, std::string_view, std::string_view, std::string_view) override;

    nes::corojob<std::optional<user_data>> get_by_username(std::string_view) override;
    nes::corojob<std::optional<user_data>> get_by_email(std::string_view) override;
    nes::corojob<std::optional<user_data>> get_by_id(std::uint32_t) override;
    nes::corojob<void>
    update_last_login(std::uint32_t, std::optional<std::string_view>, std::chrono::system_clock::time_point) override;
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace nes;
using namespace nes::db;

sqlite_user_repository::sqlite_user_repository(sqlite_conn& db, logger& log)
  : m_db { db }
  , m_log { log }
{

}

corojob<user_data>
sqlite_user_repository::create(string_view username, string_view email, string_view pass, string_view salt)
{
    m_log.info(format("user repository create '{}'", username));

    const auto sql = format(
      "INSERT INTO user\n"
      "  (username, email, passwd, salt)\n"
      "VALUES\n"
      "  ('{}', '{}', '{}', '{}')\n"
      "RETURNING id", username, email, pass, salt
    );

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    co_return user_data {
      .id = static_cast<unsigned>(stoi(row.at(0).value())),
      .username = string { username },
      .email = string { email },
      .password = string { pass },
      .salt = string { salt },
      .last_refresh_token = nullopt,
      .last_login = nullopt,
    };

}

corojob<optional<user_data>> sqlite_user_repository::get_by_username(string_view username)
{
    m_log.info(format("user repository get_by_username '{}'", username));

    const auto sql = format(
      "SELECT u.id, u.email, u.passwd, u.salt, u.last_refresh_token, u.last_login\n"
      "  FROM user u\n"
      " WHERE 1 = 1\n"
      "   AND u.username = '{}'", username
    );

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    if (row.empty())
      co_return nullopt;

    co_return user_data {
      .id = static_cast<unsigned>(stoi(row.at(0).value())),
      .username = string { username },
      .email = row.at(1).value(),
      .password = row.at(2).value(),
      .salt = row.at(3).value(),
      .last_refresh_token = row.at(4),
      .last_login = row.at(5).and_then([](const auto& value) { return optional { parse_time(value) }; }),
    };
}

corojob<optional<user_data>> sqlite_user_repository::get_by_email(string_view email)
{
    m_log.info(format("user repository get_by_email '{}'", email));

    const auto sql = format(
      "SELECT u.id, u.username, u.passwd, u.salt, u.last_refresh_token, u.last_login\n"
      "  FROM user u\n"
      " WHERE 1 = 1\n"
      "   AND u.email = '{}'", email
    );

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    if (row.empty())
      co_return nullopt;

    co_return user_data {
      .id = static_cast<unsigned>(stoi(row.at(0).value())),
      .username = row.at(1).value(),
      .email = string { email },
      .password = row.at(2).value(),
      .salt = row.at(3).value(),
      .last_refresh_token = row.at(4),
      .last_login = row.at(5).and_then([](const auto& value) { return optional { parse_time(value) }; }),
    };
}


corojob<optional<user_data>> sqlite_user_repository::get_by_id(uint32_t user_id)
{
    m_log.info(format("user repository get_by_id '{}'", user_id));

    const auto sql = format(
      "SELECT u.username, u.email, u.passwd, u.salt, u.last_refresh_token, u.last_login\n"
      "  FROM user u\n"
      " WHERE 1 = 1\n"
      "   AND u.id = '{}'", user_id
    );

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    if (row.empty())
      co_return nullopt;

    co_return user_data {
      .id = user_id,
      .username = row.at(0).value(),
      .email = row.at(1).value(),
      .password = row.at(2).value(),
      .salt = row.at(3).value(),
      .last_refresh_token = row.at(4),
      .last_login = row.at(5).and_then([](const auto& value) { return optional { parse_time(value) }; }),
    };
}

corojob<void>
sqlite_user_repository::update_last_login(uint32_t id, optional<string_view> refresh, system_clock::time_point tp)
{
    m_log.info(format("user repository update_last_login '{}'", id));

    const auto refresh_sql_value = *refresh
      .and_then([](const auto& value) { return optional { format("'{}'", value) }; })
      .or_else([] { return optional { string { "NULL" }}; });

    const auto sql = format(
      "UPDATE user\n"
      "   SET last_refresh_token = {}\n"
      "     , last_login = '{:%FT%TZ}'\n"
      " WHERE 1 = 1\n"
      "   AND id = {}", refresh_sql_value, tp, id
    );

    co_await m_db.async_exec_sql(sql);

    co_return;
}