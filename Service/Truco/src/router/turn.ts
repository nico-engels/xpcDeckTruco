import { Router } from 'express';

import { TurnHandler } from '@app/handler/turn';

export default function (router: Router) {
  const handler = new TurnHandler();

  router.get('/turn/check/:roundId', handler.checkTurn());
  router.post('/turn/play', handler.playTurn());
}
