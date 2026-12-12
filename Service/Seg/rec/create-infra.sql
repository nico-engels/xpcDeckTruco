create table user (
  id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  username VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  passwd VARCHAR NOT NULL,
  salt VARCHAR NOT NULL,
  last_refresh_token VARCHAR,
  last_login VARCHAR
);

create table pre_auth_games (
  id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  player1_id INTEGER NOT NULL,
  player1_link VARCHAR NOT NULL,
  player1_device VARCHAR,
  player2_id INTEGER NOT NULL,
  player2_link VARCHAR NOT NULL,
  player2_device VARCHAR,
  game_id INTEGER NOT NULL
);

-- default users
insert into user
  (username, email, passwd, salt)
values
  ('xpcUsrCreator', 'sys@sysadm.io', #define, #define);