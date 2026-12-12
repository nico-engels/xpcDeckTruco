#!/bin/bash -x
set -e

## Run build shell script
# Options:
#   * build(default) -> compile the project
#   * clean          -> remove all
#   * import-deps    -> copy deps imports files

CONST_COMPILER=g++-latest
CONST_COMPILER_FLAGS="-Wall -Werror -std=c++26 -fmodules-ts"
CONST_COMPILER_FLAGS_MODE=-g
CONST_COMPILER_FLAGS_COVERAGE=--coverage

EXE_COMPILE="${CONST_COMPILER} ${CONST_COMPILER_FLAGS} ${CONST_COMPILER_FLAGS_MODE} ${CONST_COMPILER_FLAGS_COVERAGE}"

build() {
  rm -f ../bin/main.* \
    ../bin/app_config.* \
    ../bin/auth_controller.* \
    ../bin/auth_usecase.* \
    ../bin/logger.* \
    ../bin/pre_game_controller.* \
    ../bin/pre_game_repository.* \
    ../bin/pre_game_usecase.* \
    ../bin/routes.* \
    ../bin/seg \
    ../bin/service_exc.* \
    ../bin/truco_rest_service.* \
    ../bin/user_repository.*

  wait

  $EXE_COMPILE ../src/app_config.cppm -c -o ../bin/app_config.o &
  $EXE_COMPILE ../src/logger.cppm -c -o ../bin/logger.o &
  $EXE_COMPILE ../src/service_exc.cppm -c -o ../bin/service_exc.o &

  wait

  $EXE_COMPILE ../src/pre-game/pre_game_repository.cppm -c -o ../bin/pre_game_repository.o & #deps logger
  $EXE_COMPILE ../src/truco-api/truco_rest_service.cppm -c -o ../bin/truco_rest_service.o & #deps app_config logger
  $EXE_COMPILE ../src/user/user_repository.cppm -c -o ../bin/user_repository.o & #deps logger

  wait

  $EXE_COMPILE ../src/auth/auth_usecase.cppm -c -o ../bin/auth_usecase.o & #deps app_config logger service_exc user_repository
  $EXE_COMPILE ../src/pre-game/pre_game_usecase.cppm -c -o ../bin/pre_game_usecase.o & #deps app_config logger service_exc pre_game_repository truco_rest_service user_repository

  wait

  $EXE_COMPILE ../src/auth/auth_controller.cppm -c -o ../bin/auth_controller.o & #deps app_config auth_usecase logger service_exc user_repository
  $EXE_COMPILE ../src/pre-game/pre_game_controller.cppm -c -o ../bin/pre_game_controller.o & #deps app_config logger pre_game_repository pre_game_usecase truco_rest_service user_repository

  wait

  $EXE_COMPILE ../src/routes.cppm -c -o ../bin/routes.o & #deps app_config auth_controller logger pre_game_controller

  wait

  $EXE_COMPILE ../src/main.cppm -c -o ../bin/main.o & #deps app_config routes

  wait

  $EXE_COMPILE \
    ../bin/main.o \
    ../bin/app_config.o \
    ../bin/auth_controller.o \
    ../bin/auth_usecase.o \
    ../bin/logger.o \
    ../bin/pre_game_controller.o \
    ../bin/pre_game_repository.o \
    ../bin/pre_game_usecase.o \
    ../bin/routes.o \
    ../bin/service_exc.o \
    ../bin/truco_rest_service.o \
    ../bin/user_repository.o \
    -lssl -lcrypto -lsqlite3 \
    ../bin/libnes.a \
    -lstdc++exp \
    -o ../bin/seg
}

clean() {
  rm -rf ../bin/*
  rm -rf ./gcm.cache
}

import_deps() {
  # nes
  if [ -f "../../../../../C[++]/Poup-v4/Back-end/Static-library/Nes-lib/build/gcm.cache/nes.gcm" ]; then
    [ -d ./gcm.cache ] || mkdir ./gcm.cache
    cp ../../../../../C\[++\]/Poup-v4/Back-end/Static-library/Nes-lib/build/gcm.cache/* ./gcm.cache/
    cp ../../../../../C\[++\]/Poup-v4/Back-end/Static-library/Nes-lib/bin/libnes.a ../bin/libnes.a
  else
    echo Dep nes not exists
  fi
  # /nes
}

if [ "$#" -eq 0 ]; then
  COMMAND="build"
elif [ "$#" -eq 1 ]; then
  COMMAND=$1
else
  echo Invalid parameters
  exit 1
fi

case "$COMMAND" in
  "build")
    build
    ;;
  "clean")
    clean
    ;;
  "import-deps")
    import_deps
    ;;
  *)
    echo Invalid $1 command
    ;;

esac
exit 0
