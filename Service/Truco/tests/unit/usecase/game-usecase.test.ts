import { GameRepository, games } from "@app/repository/game";
import { GameUsecase } from "@app/usecase/game-usecase";
import { RoundUsecase } from "@app/usecase/round-usecase";
import { Logger } from "@app/util/logger";

describe('#unit usecase // game', () => {
  let mockRepo: jest.Mocked<GameRepository>;
  let mockRoundUsecase: jest.Mocked<RoundUsecase>;
  let mockLogger: jest.Mocked<Logger>;
  let usecase: GameUsecase;

  beforeEach(() => {
      jest.clearAllMocks();

      mockRepo = {
        getGameById: jest.fn(),
        createGame: jest.fn(),
        updateGame: jest.fn(),
        listGamesByUsername: jest.fn(),
        initializeDbEngine: jest.fn(),
      } as jest.Mocked<GameRepository>;

      mockRoundUsecase = {
        newRound: jest.fn(),
        allInfoTurnsByRound: jest.fn(),
        finishRound: jest.fn(),
        allRounds: jest.fn(),
        lastRound: jest.fn(),
      } as unknown as jest.Mocked<RoundUsecase>;

      mockLogger = {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
      };

      usecase = new GameUsecase(mockRepo, mockRoundUsecase, mockLogger);
  });

  describe('info game', () => {
    it('Should return game information successfully', async () => {
      const expected = {
        gameId: 444,
        readonly: false,
        token: {
          username: 'aura',
        },
        dataGame: {
          id: 444,
          player1: 'aura',
          player2: 'ego',
          player1Score: 6,
          player2Score: 7,
          startPlay: new Date(Date.now() - 60),
          lastPlay: new Date(),
          rounds: [
            {
              id: 11,
              game: null as unknown as games,
              seq: 1,
              player1Cards: '7♠Q♥4♥',
              player2Cards: 'J♥3♥J♠',
              trumpCard: '3♦',
              starterPlayer: 'ego',
              finished: false,
              score: 1,
              turns: [],
            },
          ],
        },
      };

      mockRepo.getGameById.mockResolvedValue(expected.dataGame);

      const result = await usecase.infoGame(expected);

      expect(mockRepo.getGameById).toHaveBeenCalledWith(expected.gameId);
      expect(result).toStrictEqual({
        id: expected.gameId,
        player1: expected.dataGame.player1,
        player1Score: expected.dataGame.player1Score,
        player2: expected.dataGame.player2,
        player2Score: expected.dataGame.player2Score,
        readonly: expected.readonly,
        startPlay: expected.dataGame.startPlay,
        lastPlay: expected.dataGame.lastPlay,
        lastRoundId: expected.dataGame.rounds[0].id,
        lastRoundSeq: expected.dataGame.rounds[0].seq,
        endPlay: undefined,
        winnerPlayer: undefined,
      });
    });

    it('Should return adapt player game information if the user is player2 successfully', async () => {
      const expected = {
        gameId: 33,
        readonly: false,
        token: {
          username: 'ego',
        },
        dataGame: {
          id: 33,
          player1: 'aura',
          player2: 'ego',
          player1Score: 6,
          player2Score: 7,
          startPlay: new Date(Date.now() - 60),
          lastPlay: new Date(),
          rounds: [
            {
              id: 11,
              game: null as unknown as games,
              seq: 1,
              player1Cards: '7♠Q♥4♥',
              player2Cards: 'J♥3♥J♠',
              trumpCard: '3♦',
              starterPlayer: 'ego',
              finished: false,
              score: 1,
              turns: [],
            },
          ],
        },
      };

      mockRepo.getGameById.mockResolvedValue(expected.dataGame);

      const result = await usecase.infoGame(expected);

      expect(mockRepo.getGameById).toHaveBeenCalledWith(expected.gameId);
      expect(result).toStrictEqual({
        id: expected.gameId,
        player1: expected.dataGame.player2,
        player1Score: expected.dataGame.player2Score,
        player2: expected.dataGame.player1,
        player2Score: expected.dataGame.player1Score,
        readonly: expected.readonly,
        startPlay: expected.dataGame.startPlay,
        lastPlay: expected.dataGame.lastPlay,
        lastRoundId: expected.dataGame.rounds[0].id,
        lastRoundSeq: expected.dataGame.rounds[0].seq,
        endPlay: undefined,
        winnerPlayer: undefined,
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should return readonly game information successfully', async () => {
      const expected = {
        gameId: 33,
        readonly: true,
        token: {
          username: 'anyone',
        },
        dataGame: {
          id: 33,
          player1: 'aura',
          player2: 'ego',
          player1Score: 6,
          player2Score: 7,
          startPlay: new Date(Date.now() - 60),
          lastPlay: new Date(),
          rounds: [
            {
              id: 11,
              game: null as unknown as games,
              seq: 1,
              player1Cards: '7♠Q♥4♥',
              player2Cards: 'J♥3♥J♠',
              trumpCard: '3♦',
              starterPlayer: 'aura',
              finished: false,
              score: 1,
              turns: [],
            },
          ],
        },
      };

      mockRepo.getGameById.mockResolvedValue(expected.dataGame);

      const result = await usecase.infoGame(expected);

      expect(mockRepo.getGameById).toHaveBeenCalledWith(expected.gameId);
      expect(result).toStrictEqual({
        id: expected.gameId,
        player1: expected.dataGame.player1,
        player1Score: expected.dataGame.player1Score,
        player2: expected.dataGame.player2,
        player2Score: expected.dataGame.player2Score,
        readonly: expected.readonly,
        startPlay: expected.dataGame.startPlay,
        lastPlay: expected.dataGame.lastPlay,
        lastRoundId: expected.dataGame.rounds[0].id,
        lastRoundSeq: expected.dataGame.rounds[0].seq,
        endPlay: undefined,
        winnerPlayer: undefined,
      });
    });

    it('Should return adapt player game information if the user is player2 but not gameid uccessfully', async () => {
      const expected = {
        gameId: 33,
        readonly: true,
        token: {
          username: 'ego',
          gameId: 11,
        },
        dataGame: {
          id: 33,
          player1: 'aura',
          player2: 'ego',
          player1Score: 6,
          player2Score: 7,
          startPlay: new Date(Date.now() - 60),
          lastPlay: new Date(),
          rounds: [
            {
              id: 11,
              game: null as unknown as games,
              seq: 1,
              player1Cards: '7♠Q♥4♥',
              player2Cards: 'J♥3♥J♠',
              trumpCard: '3♦',
              starterPlayer: 'ego',
              finished: false,
              score: 1,
              turns: [],
            },
          ],
        },
      };

      mockRepo.getGameById.mockResolvedValue(expected.dataGame);

      const result = await usecase.infoGame(expected);

      expect(mockRepo.getGameById).toHaveBeenCalledWith(expected.gameId);
      expect(result).toStrictEqual({
        id: expected.gameId,
        player1: expected.dataGame.player2,
        player1Score: expected.dataGame.player2Score,
        player2: expected.dataGame.player1,
        player2Score: expected.dataGame.player1Score,
        readonly: expected.readonly,
        startPlay: expected.dataGame.startPlay,
        lastPlay: expected.dataGame.lastPlay,
        lastRoundId: expected.dataGame.rounds[0].id,
        lastRoundSeq: expected.dataGame.rounds[0].seq,
        endPlay: undefined,
        winnerPlayer: undefined,
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should throw if not found game', async () => {
      const expected = {
        gameId: 444,
        token: {
          username: 'aura',
        },
      };

      mockRepo.getGameById.mockResolvedValue(null);

      await expect(usecase.infoGame(expected)).rejects.toThrow('not found');
      expect(mockRepo.getGameById).toHaveBeenCalledWith(expected.gameId);
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('new game', () => {

    it('Should create the game successfully', async () => {
      const expected = {
        token: {
          username: 'reporting',
        },
        opponentUsername: 'acknowledged',
        dataGame: {
          id: 22,
          player1: 'reporting',
          player2: 'acknowledged',
          player1Score: 0,
          player2Score: 0,
          startPlay: new Date(),
          lastPlay: new Date(),
          rounds: [],
        },
        dataRound: {
          id: 55,
          game: null as unknown as games,
          seq: 1,
          player1Cards: '6♥2♠J♣',
          player2Cards: '3♦K♥K♦',
          trumpCard: 'Q♠',
          starterPlayer: 'reporting',
          finished: false,
          score: 1,
          turns: [],
        }
      };

      mockRepo.createGame.mockResolvedValue(expected.dataGame);

      mockRoundUsecase.newRound.mockResolvedValue(expected.dataRound);

      const result = await usecase.newGame(expected);

      expect(mockRepo.createGame).toHaveBeenCalledWith({
        player1: expected.token.username,
        player2: expected.opponentUsername,
        player1Score: 0,
        player2Score: 0,
        startPlay: expected.dataGame.startPlay,
      });
      expect(mockRoundUsecase.newRound).toHaveBeenCalledWith(expected.dataGame, 1);
      expect(result).toStrictEqual({
        id: expected.dataGame.id,
        startRoundId: expected.dataRound.id,
        player1Cards: expected.dataRound.player1Cards,
        trumpCard: expected.dataRound.trumpCard,
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('Should throw to create a game with itself', async () => {
      const expected = {
        token: {
          username: 'reporting',
        },
        opponentUsername: 'reporting',
      };

      await expect(usecase.newGame(expected)).rejects.toThrow('Username cannot reference itself!');
      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('list games', () => {
    it('Should return games successfully', async () => {
      const expected = {
        token: {
          username: 'azul',
        },
        dataGames: [
          {
            id: 22,
            player1: 'reporting',
            player2: 'azul',
            player1Score: 5,
            player2Score: 9,
            startPlay: new Date('2026-12-05T01:01:00Z'),
          },
          {
            id: 23,
            player1: 'azul',
            player2: 'acknowledged',
            player1Score: 5,
            player2Score: 0,
            startPlay: new Date('2026-12-11T00:01:00Z'),
          },
          {
            id: 44,
            player1: 'azul',
            player2: 'reporting',
            player1Score: 5,
            player2Score: 12,
            startPlay: new Date('2026-12-01T00:01:00Z'),
            endPlay: new Date('2026-12-01T00:01:00Z'),
          },
        ]
      };

      mockRepo.listGamesByUsername.mockResolvedValue(expected.dataGames);

      const result = await usecase.listGames(expected);

      expect(mockRepo.listGamesByUsername).toHaveBeenCalledWith(expected.token.username);
      expect(result).toStrictEqual({
        gamesCount: expected.dataGames.length,
        games: expected.dataGames,
      });
      expect(mockLogger.error).not.toHaveBeenCalled();
    });
  });

});