import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { TurnController } from '@app/controller/turn';
import { Logger } from '@app/util/logger';
import { TurnErrorCodes } from '@app/usecase/turn-interfaces';
import { TurnError, TurnUsecase } from '@app/usecase/turn-usecase';

describe('#unit controller // turn', () => {
  let mockTurnUsecase: jest.Mocked<TurnUsecase>;
  let mockLogger: jest.Mocked<Logger>;
  let res: jest.Mocked<Response>;
  let controller: TurnController;

  beforeEach(() => {
    jest.clearAllMocks();

    mockTurnUsecase = {
      checkTurn: jest.fn(),
      playTurn: jest.fn(),
    } as unknown as jest.Mocked<TurnUsecase>;

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    controller = new TurnController(mockTurnUsecase, mockLogger);

    res = {
      end: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    } as unknown as jest.Mocked<Response>;
  });

  describe('check turn', () => {
    it('Should check turn successfully', async () => {
      const expected = {
        roundId: 4545,
        roundSeq: 1,
        gameId: 7771,
        starterPlayer: 'Bilu',
        nextPlayer: 'Et',
        score: 1,
        trumpCard: '7♠',
        player1: 'Et',
        player2: 'Bilu',
        playerCards: ['5♠', '3♣', 'Q♠'],
        playerCardsRemaining: ['5♠', '3♣', 'Q♠'],
        turnsCount: 0,
        turns: [],
        triTurnWinner: [],
        possibleActions: ['Tr', 'Gu'],
        readonly: false,
      };
      const req = {
        headers: { username: 'Et' },
        params: { roundId: '4545' },
      } as unknown as Request;

      mockTurnUsecase.checkTurn.mockResolvedValue(expected);

      await controller.checkTurn(req, res);

      expect(mockTurnUsecase.checkTurn).toHaveBeenCalledWith({
        token: { username: 'Et' },
        roundId: 4545,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({ status: 'success', data: expected });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should return bad request for invalid input', async () => {
      const req = {
        headers: { username: 'Et' },
        params: { roundId: 'not-a-number' },
      } as unknown as Request;

      await controller.checkTurn(req, res);

      expect(mockTurnUsecase.checkTurn).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        data: { message: 'input validation error' },
      });
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('error in validation'));
    });

    it('Should map a missing round error to conflict', async () => {
      const req = {
        headers: { username: 'Et' },
        params: { roundId: '4545' },
      } as unknown as Request;

      mockTurnUsecase.checkTurn.mockRejectedValue(new TurnError(TurnErrorCodes.NOT_FOUND));

      await controller.checkTurn(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.CONFLICT);
      expect(res.json).not.toHaveBeenCalled();
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('play turn', () => {
    it('Should play turn successfully', async () => {
      const input = {
        username: 'Et',
        roundId: 4545,
        prevSeq: 0,
        cardOrAction: '5♠',
      };
      const expected = { id: 123 };
      const req = {
        headers: { username: input.username },
        body: {
          roundId: input.roundId,
          prevSeq: input.prevSeq,
          cardOrAction: input.cardOrAction,
        },
      } as unknown as Request;

      mockTurnUsecase.playTurn.mockResolvedValue(expected);

      await controller.playTurn(req, res);

      expect(mockTurnUsecase.playTurn).toHaveBeenCalledWith({
        token: { username: input.username },
        roundId: input.roundId,
        prevSeq: input.prevSeq,
        cardOrAction: input.cardOrAction,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({ status: 'success', data: expected });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should return bad request for invalid input', async () => {
      const req = {
        headers: { username: 'Et' },
        body: { roundId: '4545', prevSeq: 0 },
      } as unknown as Request;

      await controller.playTurn(req, res);

      expect(mockTurnUsecase.playTurn).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        data: { message: 'input validation error' },
      });
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('error in validation'));
    });

    it('Should map a business error to conflict', async () => {
      const req = {
        headers: { username: 'Et' },
        body: { roundId: 4545, prevSeq: 0, cardOrAction: '5♠' },
      } as unknown as Request;

      mockTurnUsecase.playTurn.mockRejectedValue(
        new TurnError(TurnErrorCodes.BUSINESS, 'Round is over!'),
      );

      await controller.playTurn(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.CONFLICT);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        data: { message: 'Round is over!' },
      });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should map a generic error to internal server error', async () => {
      const req = {
        headers: { username: 'Et' },
        body: { roundId: 4545, prevSeq: 0, cardOrAction: '5♠' },
      } as unknown as Request;

      mockTurnUsecase.playTurn.mockRejectedValue(new Error('unexpected failure'));

      await controller.playTurn(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.json).not.toHaveBeenCalled();
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it('Should map a unexpected error to internal server error', async () => {
      const req = {
        headers: { username: 'Et' },
        body: { roundId: 4545, prevSeq: 0, cardOrAction: '5♠' },
      } as unknown as Request;

      mockTurnUsecase.playTurn.mockRejectedValue('111');

      await controller.playTurn(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.json).not.toHaveBeenCalled();
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });
});
