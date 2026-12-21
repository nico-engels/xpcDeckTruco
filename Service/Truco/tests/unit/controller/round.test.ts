import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { RoundController } from '@app/controller/round';
import { Logger } from '@app/util/logger';
import { RoundError, RoundUsecase } from '@usecase/round-usecase';
import { RoundErrorCodes } from '@app/usecase/round-interfaces';

describe('#unit controller // round', () => {
  let mockRoundUsecase: jest.Mocked<RoundUsecase>;
  let mockLogger: jest.Mocked<Logger>;
  let res: jest.Mocked<Response>;
  let controller: RoundController;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRoundUsecase = {
      finishRound: jest.fn(),
      allRounds: jest.fn(),
      lastRound: jest.fn(),
    } as unknown as jest.Mocked<RoundUsecase>;

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    controller = new RoundController(mockRoundUsecase, mockLogger);

    res = {
      end: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    } as unknown as jest.Mocked<Response>;
  });

  describe('finish round', () => {
    it('Should finish round successfully', async () => {
      const expected = {
        username: 'Et',
        roundId: 4545,
        winner: 'Et',
        finished: true,
        nextRound: {
          id: 4546,
          seq: 1,
          playerCards: '5♠3♣Q♠',
          trumpCard: '7♠',
          startPlayer: 'Bilu',
        },
      };
      const req = {
        headers: {
          username: expected.username,
        },
        params: {
          roundId: expected.roundId,
        },
      } as unknown as Request;

      mockRoundUsecase.finishRound.mockResolvedValue(expected);

      await controller.finishRound(req, res);

      expect(mockRoundUsecase.finishRound).toHaveBeenCalledWith({
        token: { username: expected.username },
        roundId: expected.roundId,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        data: expected,
      });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should return bad request for invalid input', async () => {
      const req = {
        headers: { username: 'anyone' },
        params: { gameId: 'not-a-number' },
      } as unknown as Request;

      await controller.finishRound(req, res);

      expect(mockRoundUsecase.finishRound).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', data: { message: 'input validation error' }});
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('error in validation'));
    });
  });

  describe('all rounds', () => {
    it('Should list all rounds successfully', async () => {
      const expected = {
        gameId: 1,
        username: 'Rocky',
        rounds: [
          {
            id: 123123,
            seq: 2,
            playerCards: [ '2♠', 'J♦', 'J♠'],
            trumpCard: 'J♣',
            score: 3,
            starterPlayer: 'Rocky',
          },
          {
            id: 123122,
            seq: 1,
            playerCards: [ '7♠', 'Q♥', '4♥'],
            trumpCard: '7♥',
            score: 1,
            starterPlayer: 'Apollo',
            winnerPlayer: 'Apollo',
          },
        ]
      };

      const req = {
        headers: {
          username: expected.username,
        },
        params: {
          gameId: expected.gameId,
        },
      } as unknown as Request;

      mockRoundUsecase.allRounds.mockResolvedValue({
        rounds: expected.rounds,
        roundsCount: expected.rounds.length,
      });

      await controller.allRounds(req, res);

      expect(mockRoundUsecase.allRounds).toHaveBeenCalledWith({
        token: { username: expected.username },
        gameId: expected.gameId,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        data: {
          rounds: expected.rounds,
          roundsCount: expected.rounds.length,
        },
      });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

  describe('last round', () => {
    it('Should list last round successfully', async () => {
      const expected = {
        gameId: 1,
        username: 'Ann',
        id: 3,
        seq: 3,
        readonly: true,
        playerCards: [],
        trumpCard: 'J♦',
        score: 1,
        starterPlayer: 'Ann'
      };

      const req = {
        headers: {
          username: expected.username,
        },
        params: {
          gameId: expected.gameId,
        },
      } as unknown as Request;

      mockRoundUsecase.lastRound.mockResolvedValue(expected);

      await controller.lastRound(req, res);

      expect(mockRoundUsecase.lastRound).toHaveBeenCalledWith({
        token: { username: expected.username },
        gameId: expected.gameId,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        data: expected,
      });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should map a missing game error to not found', async () => {
      const req = {
        headers: {
          username: 'anyone',
        },
        params: {
          gameId: '7771',
        },
      } as unknown as Request;

      mockRoundUsecase.lastRound.mockRejectedValue(new RoundError(RoundErrorCodes.NOT_FOUND, 'not'));

      await controller.lastRound(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.NOT_FOUND);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        data: {
          message: 'not',
        },
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should map a generic error to internal server error', async () => {
      const req = {
        headers: {
          username: 'anyone111',
        },
        params: {
          gameId: '7772',
        },
      } as unknown as Request;

      mockRoundUsecase.lastRound.mockRejectedValue(new Error('abv'));

      await controller.lastRound(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.json).not.toHaveBeenCalled();
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it('Should map a unexpected error to internal server error', async () => {
      const req = {
        headers: {
          username: 'anyone111',
        },
        params: {
          gameId: '7772',
        },
      } as unknown as Request;

      mockRoundUsecase.lastRound.mockRejectedValue('abv');

      await controller.lastRound(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.json).not.toHaveBeenCalled();
      expect(mockLogger.error).toHaveBeenCalled();
    });

  });

});
