import express from 'express';

import game from '@app/router/game';
import round from '@app/router/round';
import turn from '@app/router/turn';

const router = express.Router();

export default function () {
  game(router);
  round(router);
  turn(router);

  return router;
}
