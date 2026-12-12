export module pre_game_usecase;

import std;
import nes;

import app_config;
import logger;
import service_exc;
import pre_game_repository;
import truco_rest_service;
import user_repository;

// Interface
export {
  struct new_pre_game_result final
  {
    std::uint32_t game_id;
    std::string player1_link;
    std::string player2_link;
  };

  struct list_item_pre_game_result final
  {
    std::uint32_t pre_game_id;
    std::string player1;
    std::string player1_link;
    std::string player2;
    std::string player2_link;
    std::uint32_t game_id;
  };

  struct list_pre_game_result final
  {
    std::vector<list_item_pre_game_result> pre_game_list;
  };

  struct consume_pre_game_result final
  {
    std::uint32_t game_id;
    std::string player1;
    std::string player2;
    std::string token_type;
    std::string access_token;
    std::string refresh_token;
    std::chrono::system_clock::time_point expires_in;
  };

  class pre_game_usecase final
  {
    pre_game_repository& m_repo;
    user_repository& m_user_repo;
    truco_rest_service& m_truco_service;
    logger& m_log;

  public:
    pre_game_usecase(pre_game_repository&, user_repository&, truco_rest_service&, logger&);

    nes::corojob<new_pre_game_result> new_game(std::string_view, std::string_view, std::string_view);
    nes::corojob<list_pre_game_result> list_games(std::string_view);
    nes::corojob<consume_pre_game_result> consume_link(std::string_view, std::string_view);
  };
}

// Implementation
using namespace std;
using namespace std::chrono;
using namespace std::chrono_literals;
using namespace nes;
using namespace nes::web;

pre_game_usecase::pre_game_usecase(pre_game_repository& repo, user_repository& user_repo, truco_rest_service& service, logger& log)
  : m_repo { repo }
  , m_user_repo { user_repo }
  , m_truco_service { service }
  , m_log { log }
{

}

corojob<new_pre_game_result> pre_game_usecase::new_game(string_view username, string_view player1, string_view player2)
{
    m_log.info(format("Attempt '{}' new pre-auth game '{}'x'{}'", username, player1, player2));

    if (username != app_config::admin_user)
      throw pre_game_exc { "this user cannot create pre-authorized games!" };

    if (player1 == player2)
      throw pre_game_exc { "username cannot reference itself!" };

    const auto user1 = co_await m_user_repo.get_by_username(player1);
    const auto user2 = co_await m_user_repo.get_by_username(player2);
    if (!user1 || !user2)
      throw pre_game_exc { "user not found" };

    const auto [game_id] = co_await m_truco_service.new_game(player1, player2);

    const auto player1_link = to_base64_url(generate_random_bytes(random_integer(15, 20)));
    const auto player2_link = to_base64_url(generate_random_bytes(random_integer(15, 20)));

    co_await m_repo.create(user1->id, player1_link, user2->id, player2_link, game_id);

    m_log.info(format("new game ok '{}'", game_id));

    co_return new_pre_game_result {
      .game_id = game_id,
      .player1_link = player1_link,
      .player2_link = player2_link,
    };
}

corojob<list_pre_game_result> pre_game_usecase::list_games(string_view username)
{
    m_log.info("Attempt list all pre-auth game");

    if (username != app_config::admin_user)
      throw pre_game_exc { "this user cannot list pre-authorized games!" };

    const auto data = co_await m_repo.list();

    vector<list_item_pre_game_result> result;

    for (const auto& d : data)
      result.push_back(list_item_pre_game_result {
        .pre_game_id = d.id,
        .player1 = d.player1,
        .player1_link = d.player1_link,
        .player2 = d.player2,
        .player2_link = d.player2_link,
        .game_id = d.game_id,
      });

    co_return list_pre_game_result {
      .pre_game_list = move(result)
    };
}

corojob<consume_pre_game_result> pre_game_usecase::consume_link(string_view player_link, string_view device_id)
{
    m_log.info(format("Attempt consume pre-auth game device '{}'", device_id));

    const auto pre_game = co_await m_repo.get_by_link(player_link);

    if (!pre_game)
      throw pre_game_exc { "pre game not found" };

    if (pre_game->player1_device)
    {
      if (pre_game->player1_device.value() != device_id)
        throw pre_game_exc { "pre game already consumed" };
    }
    else
      co_await m_repo.update_player_device(pre_game->id, pre_game->swapped_players.value(), device_id);

    const auto issued_at = system_clock::now();
    const auto expires_in = issued_at + app_config::token_duration;

    const auto jwt_payload = json({
      json("userId", static_cast<int>(pre_game->player1_id)),
      json("username", pre_game->player1.value()),
      json("gameId", static_cast<int>(pre_game->game_id)),
      json("iat", static_cast<int>(duration_cast<seconds>(issued_at.time_since_epoch()).count())),
      json("exp", static_cast<int>(duration_cast<seconds>(expires_in.time_since_epoch()).count()))
    });

    const auto jwt = jwt_encode(jwt_payload, app_config::token_jwt_sig);

    const auto refresh_token = to_base64(generate_random_bytes(6), false, false);

    co_await m_user_repo.update_last_login(pre_game->player1_id, refresh_token, issued_at);

    m_log.info(format("consume link game ok '{}'x'{}'({})",
      pre_game->player1.value(), pre_game->player2.value(), pre_game->game_id));

    co_return consume_pre_game_result {
      .game_id = pre_game->game_id,
      .player1 = pre_game->player1.value(),
      .player2 = pre_game->player2.value(),
      .token_type = "Bearer",
      .access_token = jwt,
      .refresh_token = refresh_token,
      .expires_in = expires_in,
    };
}
