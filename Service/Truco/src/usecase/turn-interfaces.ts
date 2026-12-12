import { coerce, Infer, number, object, optional, string } from 'superstruct';

import { rounds } from '@app/repository/round';
import { AppTokenSchema } from '@usecase/common-interfaces';

export enum TurnErrorCodes {
  BUSINESS = 'BUSINESS',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  NOT_YOUR_TURN = 'NOT_YOUR_TURN',
};

const stringToNumber = coerce(number(), string(), (value) => {
  return Number.parseInt(value);
});

export const CheckTurnInputSchema = object({
  token: AppTokenSchema,
  roundId: stringToNumber,
});

export type CheckTurnInput = Infer<typeof CheckTurnInputSchema>;

export interface CheckTurnResult {
  roundId: number;
  roundSeq: number;
  gameId: number;
  starterPlayer: string;
  nextPlayer?: string;
  score: number;
  trumpCard: string;
  player1: string;
  player2: string;
  playerCards: string[];
  playerCardsRemaining: string[];
  turnsCount: number;
  turns: {
    id: number;
    seq: number;
    player: string;
    cardOrAction: string;
    when: Date;
  }[];
  triTurnWinner: (string | '-')[];
  roundWinner?: string;
  lastTurnSeq?: number;
  possibleActions: string[];
  readonly: boolean;
};

export const PlayTurnInputSchema = object({
  token: AppTokenSchema,
  roundId: number(),
  prevSeq: number(),
  cardOrAction: string(),
});

export type PlayTurnInput = Infer<typeof PlayTurnInputSchema>;

export interface PlayTurnResult {
  id: number;
}

export interface InfoRoundsLogic {
  round: rounds;
  player1CardsArr: string[];
  player2CardsArr: string[];
  player1CardsRemaining: string[];
  player2CardsRemaining: string[];
  triTurnWinner: (string | '-')[];
  roundWinner?: string;
  nextPlayer?: string;
  askElevate?: string;
  lastTurnSeq?: number;
  possibleActions: string[];
}