import { Router } from 'express';

import { GameHandler } from '@app/handler/game';

export default function (router: Router) {
  const handler = new GameHandler();

  router.post('/game/new', handler.newGame());
  router.get('/game/info/:gameId', handler.infoGame());
  router.get('/game/list', handler.listGames());
}
