import { Router } from 'express';

import { RoundHandler } from '@app/handler/round';

export default function (router: Router) {
  const handler = new RoundHandler();

  router.get('/round/all/:gameId', handler.allRounds());
  router.get('/round/last/:gameId', handler.lastRound());
  router.post('/round/end', handler.finishRound());
}
