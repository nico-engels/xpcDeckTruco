export module app_config;

import std;

export namespace app_config {
  // Server
  constexpr auto port = 7700;
  constexpr auto pub_cert = "../rec/expired-localhost-public.pem";
  constexpr auto priv_cert = "../rec/expired-localhost-private.pem";

  constexpr auto polling_threads_duration = std::chrono::milliseconds { 500 };
  constexpr auto polling_run_loop_idle_duration = std::chrono::milliseconds { 100 };

  constexpr auto db_connection_string = "../rec/data.db";

  // Domain
  constexpr auto truco_api_rest_host = "localhost";
  constexpr auto truco_api_rest_port = 7701;

  constexpr auto token_duration = std::chrono::minutes { 25 };
  constexpr auto refresh_token_duration = std::chrono::days { 3 };
  constexpr auto token_jwt_sig = "12345678901234567890123456789012";
  constexpr auto admin_user = "xt-admin";
  constexpr auto creator_user = "xpcUsrCreator";
}