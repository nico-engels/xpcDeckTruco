import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { GameController } from '@app/controller/game';
import { Logger } from '@app/util/logger';
import { GameErrorCodes } from '@usecase/game-interfaces';
import { GameError, GameUsecase } from '@usecase/game-usecase';

describe('#unit controller // game', () => {
  let mockGameUsecase: jest.Mocked<GameUsecase>;
  let mockLogger: jest.Mocked<Logger>;
  let res: jest.Mocked<Response>;
  let controller: GameController;

  beforeEach(() => {
    jest.clearAllMocks();

    mockGameUsecase = {
      infoGame: jest.fn(),
      newGame: jest.fn(),
      listGames: jest.fn(),
    } as unknown as jest.Mocked<GameUsecase>;

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    controller = new GameController(mockGameUsecase, mockLogger);

    res = {
      end: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    } as unknown as jest.Mocked<Response>;
  });

  describe('info game', () => {
    it('Should return game information successfully', async () => {
      const expected = {
        id: 7771,
        player1: 'guga',
        player1Score: 0,
        player2: 'roger',
        player2Score: 6,
        readonly: true,
        startPlay: new Date('2026-01-01T10:00:00.000Z'),
        lastPlay: new Date('2026-01-01T11:00:00.000Z'),
        lastRoundId: 5564,
        lastRoundSeq: 1212,
      };
      const req = {
        headers: {
          username: 'anyone',
        },
        params: {
          gameId: '7771',
        },
      } as unknown as Request;

      mockGameUsecase.infoGame.mockResolvedValue(expected);

      await controller.infoGame(req, res);

      expect(mockGameUsecase.infoGame).toHaveBeenCalledWith({
        gameId: 7771,
        token: { username: 'anyone' },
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

      await controller.infoGame(req, res);

      expect(mockGameUsecase.infoGame).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', data: { message: 'input validation error' }});
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('error in validation'));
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

      mockGameUsecase.infoGame.mockRejectedValue(new GameError(GameErrorCodes.NOT_FOUND));

      await controller.infoGame(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.NOT_FOUND);
      expect(res.json).not.toHaveBeenCalled();
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should return an internal server error and rethrow unexpected errors', async () => {
      const req = {
        headers: {
          username: 'anyone',
        },
        params: {
          gameId: '21'
        },
      } as unknown as Request;
      const error = new Error('unexpected failure');

      mockGameUsecase.infoGame.mockRejectedValue(error);

      await controller.infoGame(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.end).toHaveBeenCalledTimes(1);
    });
  });

  describe('new game', () => {
    it('Should create a game successfully', async () => {
      const expected = {
        game: {
          id: 7771,
          startRoundId: 67676,
          player1Cards: '3♦3♠3♥',
          trumpCard: '4♠',
        },
        username: 'zap',
        opponentUsername: 'roger',
      };

      const req = {
        headers: {
          username: expected.username,
        },
        body: {
          opponentUsername: expected.opponentUsername,
        },
      } as unknown as Request;

      mockGameUsecase.newGame.mockResolvedValue(expected.game);

      await controller.newGame(req, res);

      expect(mockGameUsecase.newGame).toHaveBeenCalledWith({
        token: {
          username: expected.username,
        },
        opponentUsername: expected.opponentUsername,
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        data: expected.game,
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should map creating a game with itself to bad request', async () => {
      const req = {
        headers: { username: 'anyone' },
        body: { opponentUsername: 'anyone' },
      } as unknown as Request;

      mockGameUsecase.newGame.mockRejectedValue(
        new GameError(GameErrorCodes.NEW_GAME_WITH_ITSELF, 'Username cannot reference itself!'),
      );

      await controller.newGame(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', data: { message: 'Username cannot reference itself!' }});
      expect(res.end).toHaveBeenCalledTimes(1);
    });

    it('Should map not existing error codes to internal server error', async () => {
      const req = {
        headers: { username: 'anyone' },
        body: { opponentUsername: 'anyone' },
      } as unknown as Request;

      mockGameUsecase.newGame.mockRejectedValue(
        new GameError(15454687 as unknown as GameErrorCodes, 'Non existent!'),
      );

      await controller.newGame(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.end).toHaveBeenCalledTimes(1);
    });

    it('Should return bad request for invalid input', async () => {
      const req = {
        headers: { username: 'anyone' },
        body: {},
      } as unknown as Request;

      await controller.newGame(req, res);

      expect(mockGameUsecase.newGame).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
      expect(res.json).toHaveBeenCalledWith({ status: 'error', data: { message: 'input validation error' }});
      expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('error in validation'));
    });
  });

  describe('list games', () => {
    it('Should list games successfully', async () => {
      const result = {
        games: [
          {
            id: 7771,
            player1Id: 131,
            player1: 'anyone',
            player1Score: 0,
            player2Id: 2,
            player2: 'roger',
            player2Score: 6,
            startPlay: new Date('2026-01-01T10:00:00.000Z'),
            endPlay: new Date('2026-01-01T11:00:00.000Z'),
          },
        ],
        gamesCount: 1,
      };
      const req = {
        headers: { username: 'anyone' },
      } as unknown as Request;

      mockGameUsecase.listGames.mockResolvedValue(result);

      await controller.listGames(req, res);

      expect(mockGameUsecase.listGames).toHaveBeenCalledWith({
        token: { username: 'anyone' },
      });
      expect(res.status).toHaveBeenCalledWith(StatusCodes.OK);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        data: result,
      });
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should map others expection as internal server error', async () => {
      const req = {
        headers: { username: 'anyone' },
      } as unknown as Request;

      mockGameUsecase.listGames.mockRejectedValue(67);

      await controller.listGames(req, res);

      expect(res.status).toHaveBeenCalledWith(StatusCodes.INTERNAL_SERVER_ERROR);
      expect(res.end).toHaveBeenCalledTimes(1);
    });
  });
});
