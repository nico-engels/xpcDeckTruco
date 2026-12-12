export module service_exc;

import nes;

// Interface
export {
  class auth_exc : public nes::nes_exc
    { using nes_exc::nes_exc; };

  class auth_pass_size : public auth_exc
    { using auth_exc::auth_exc; };

  class pre_game_exc : public nes::nes_exc
    { using nes_exc::nes_exc; };

  class microservice_exc : public nes::nes_exc
    { using nes_exc::nes_exc; };
}