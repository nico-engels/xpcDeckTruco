export module pre_game_repository;

import std;
import nes;

import logger;

// Interface
export {

  struct pre_game_data
  {
    std::uint32_t id;
    std::uint32_t player1_id;
    std::optional<std::string> player1;
    std::string player1_link;
    std::optional<std::string> player1_device;
    std::uint32_t player2_id;
    std::optional<std::string> player2;
    std::string player2_link;
    std::optional<std::string> player2_device;
    std::uint32_t game_id;
    std::optional<bool> swapped_players;
  };

  struct pre_game_list_data
  {
    std::uint32_t id;
    std::uint32_t player1_id;
    std::string player1;
    std::string player1_link;
    std::uint32_t player2_id;
    std::string player2;
    std::string player2_link;
    std::uint32_t game_id;
  };

  class pre_game_repository
  {
  public:
    virtual ~pre_game_repository() = default;

    virtual nes::corojob<pre_game_data>
    create(std::uint32_t, std::string_view, std::uint32_t, std::string_view, std::uint32_t) = 0;
    virtual nes::corojob<void> update_player_device(std::uint32_t, bool, std::string_view) = 0;

    virtual nes::corojob<std::vector<pre_game_list_data>> list() = 0;
    virtual nes::corojob<std::optional<pre_game_data>> get_by_link(std::string_view) = 0;
  };

  class sqlite_pre_game_repository final: public pre_game_repository
  {
    nes::db::sqlite_conn& m_db;
    logger& m_log;

  public:
    sqlite_pre_game_repository(nes::db::sqlite_conn&, logger&);

    nes::corojob<pre_game_data>
    create(std::uint32_t, std::string_view, std::uint32_t, std::string_view, std::uint32_t) override;
    nes::corojob<void> update_player_device(std::uint32_t, bool, std::string_view) override;

    nes::corojob<std::vector<pre_game_list_data>> list() override;
    nes::corojob<std::optional<pre_game_data>> get_by_link(std::string_view) override;
  };
}

// Implementation
using namespace std;
using namespace nes;
using namespace nes::db;

sqlite_pre_game_repository::sqlite_pre_game_repository(sqlite_conn& db, logger& log)
  : m_db { db }
  , m_log { log }
{

}

corojob<pre_game_data>
sqlite_pre_game_repository::create(
  uint32_t player1_id, string_view player1_link, uint32_t player2_id, string_view player2_link, uint32_t game_id
)
{
    m_log.info(format("pre-game repository create '{}'x'{}'", player1_id, player2_id));

    const auto sql = format(
      "INSERT INTO pre_auth_games\n"
      "  (player1_id, player1_link, player2_id, player2_link, game_id)\n"
      "VALUES\n"
      "  ({}, '{}', {}, '{}', {})\n"
      "RETURNING id", player1_id, player1_link, player2_id, player2_link, game_id
    );

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    co_return pre_game_data {
      .id = static_cast<uint32_t>(stoi(row.at(0).value())),
      .player1_id = player1_id,
      .player1_link = string { player1_link },
      .player2_id = player2_id,
      .player2_link = string { player2_link },
      .game_id = game_id,
      .swapped_players = false,
    };
}

corojob<void> sqlite_pre_game_repository::update_player_device(uint32_t id, bool swapped_players, string_view device)
{
    m_log.info(format("pre-game update player {} device '{}'", swapped_players ? 2 : 1, device));

    const string device_col = swapped_players ? "player2_device" : "player1_device";

    const auto sql = format(
      "UPDATE pre_auth_games\n"
      "   SET {} = '{}'\n"
      " WHERE 1 = 1\n"
      "   AND id = {}", device_col, device, id
    );

    co_await m_db.async_exec_sql(sql);

    co_return;
}

corojob<vector<pre_game_list_data>> sqlite_pre_game_repository::list()
{
    m_log.info("pre-game repository list");

    const auto sql =
      "SELECT pg.id\n"
      "     , pg.player1_id\n"
      "     , u1.username\n"
      "     , pg.player1_link\n"
      "     , pg.player2_id\n"
      "     , u2.username\n"
      "     , pg.player2_link\n"
      "     , pg.game_id\n"
      "  FROM pre_auth_games pg\n"
      " INNER JOIN user u1\n"
      "         ON pg.player1_id = u1.id\n"
      " INNER JOIN user u2\n"
      "         ON pg.player2_id = u2.id";

    auto rs = co_await m_db.async_query(sql);

    vector<pre_game_list_data> data;

    for (auto row = co_await rs.async_fetch_next(); !row.empty(); row = co_await rs.async_fetch_next())
      data.push_back(pre_game_list_data {
        .id = static_cast<uint32_t>(stoi(row.at(0).value())),
        .player1_id = static_cast<uint32_t>(stoi(row.at(1).value())),
        .player1 = row.at(2).value(),
        .player1_link = row.at(3).value(),
        .player2_id = static_cast<uint32_t>(stoi(row.at(4).value())),
        .player2 = row.at(5).value(),
        .player2_link = row.at(6).value(),
        .game_id = static_cast<uint32_t>(stoi(row.at(7).value())),
      });

    co_return move(data);
}

corojob<optional<pre_game_data>> sqlite_pre_game_repository::get_by_link(string_view player_link)
{
    m_log.info("pre-game repository get by link");

    const auto sql = format(
      "SELECT pg.id\n"
      "     , pg.player1_id\n"
      "     , u1.username\n"
      "     , pg.player1_link\n"
      "     , pg.player1_device\n"
      "     , pg.player2_id\n"
      "     , u2.username\n"
      "     , pg.player2_link\n"
      "     , pg.player2_device\n"
      "     , pg.game_id\n"
      "  FROM pre_auth_games pg\n"
      " INNER JOIN user u1\n"
      "         ON pg.player1_id = u1.id\n"
      " INNER JOIN user u2\n"
      "         ON pg.player2_id = u2.id\n"
      " WHERE 1 = 1\n"
      "   AND '{}' IN (pg.player1_link, pg.player2_link)", player_link);

    auto rs = co_await m_db.async_query(sql);
    const auto row = co_await rs.async_fetch_next();

    if (row.empty())
      co_return nullopt;

    if (player_link == row.at(3).value())
      co_return pre_game_data {
        .id = static_cast<uint32_t>(stoi(row.at(0).value())),
        .player1_id = static_cast<uint32_t>(stoi(row.at(1).value())),
        .player1 = row.at(2).value(),
        .player1_link = row.at(3).value(),
        .player1_device = row.at(4),
        .player2_id = static_cast<uint32_t>(stoi(row.at(5).value())),
        .player2 = row.at(6).value(),
        .player2_link = row.at(7).value(),
        .player2_device = row.at(8),
        .game_id = static_cast<uint32_t>(stoi(row.at(9).value())),
        .swapped_players = false,
      };
    else
      co_return pre_game_data {
        .id = static_cast<uint32_t>(stoi(row.at(0).value())),
        .player1_id = static_cast<uint32_t>(stoi(row.at(5).value())),
        .player1 = row.at(6).value(),
        .player1_link = row.at(7).value(),
        .player1_device = row.at(8),
        .player2_id = static_cast<uint32_t>(stoi(row.at(1).value())),
        .player2 = row.at(2).value(),
        .player2_link = row.at(3).value(),
        .player2_device = row.at(4),
        .game_id = static_cast<uint32_t>(stoi(row.at(9).value())),
        .swapped_players = true,
      };
}
