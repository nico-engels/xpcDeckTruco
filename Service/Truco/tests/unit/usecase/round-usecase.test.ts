import { GameRepository, games } from "@app/repository/game";
import { RoundRepository } from "@app/repository/round";
import { RandomTrucoUsecase } from "@app/usecase/random-truco-usecase";
import { RoundUsecase } from "@app/usecase/round-usecase";
import { Logger } from "@app/util/logger";


describe('#unit usecase // round', () => {
  let mockRepo: jest.Mocked<RoundRepository>;
  let mockGameRepo: jest.Mocked<GameRepository>;
  let mockRandomUsecase: jest.Mocked<RandomTrucoUsecase>;
  let mockLogger: jest.Mocked<Logger>;
  let usecase: RoundUsecase;

  beforeEach(() => {
      jest.clearAllMocks();

      mockRepo = {
        createRound: jest.fn(),
        updateRound: jest.fn(),
        getAllRoundsByGame: jest.fn(),
        getLastRoundByGame: jest.fn(),
        getRoundById: jest.fn(),
        initializeDbEngine: jest.fn(),
      } as jest.Mocked<RoundRepository>;

      mockGameRepo = {
        getGameById: jest.fn(),
        createGame: jest.fn(),
        updateGame: jest.fn(),
        listGamesByUsername: jest.fn(),
        initializeDbEngine: jest.fn(),
      } as jest.Mocked<GameRepository>;

      mockRandomUsecase = {
        generateDeckCards: jest.fn(),
      } as jest.Mocked<RandomTrucoUsecase>;

      mockLogger = {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
      };

      usecase = new RoundUsecase(mockRepo, mockGameRepo, mockRandomUsecase, mockLogger);
  });

  describe('new round', () => {
    it('Should create the round successfully', async () => {
      const expectedCardsGenerated = [ '2♣', '4♦', 'A♥', '5♠', '3♣', '7♠', '2♥' ];
      const expectedGameData = {
        player1: 'azure',
        player2: 'aws',
        player1Score: 2,
        player2Score: 4,
        startPlay: new Date('2026-12-18T20:25:33Z'),
      };
      const expected = {
        gameData: expectedGameData,
        roundNewData: {
          id: 1,
          game: expectedGameData as games,
          seq: 1,
          player1Cards: expectedCardsGenerated.slice(0, 3).join(''),
          player2Cards: expectedCardsGenerated.slice(3, 6).join(''),
          trumpCard: expectedCardsGenerated.slice(6, 7).join(''),
          starterPlayer: expectedGameData.player2,
          finished: false,
          score: 1,
          turns: [],
        },
        seq: 1,
      };

      mockRepo.createRound.mockResolvedValue(expected.roundNewData);
      mockRandomUsecase.generateDeckCards.mockReturnValue(expectedCardsGenerated);

      const result = await usecase.newRound(expected.gameData, expected.seq, expected.gameData.player2);

      expect(mockRepo.createRound).toHaveBeenCalledWith({
        seq: expected.roundNewData.seq,
        starterPlayer: expected.roundNewData.starterPlayer,
        player1Cards: expected.roundNewData.player1Cards,
        player2Cards: expected.roundNewData.player2Cards,
        trumpCard: expected.roundNewData.trumpCard,
        score: expected.roundNewData.score,
        turns: expected.roundNewData.turns,
        finished: expected.roundNewData.finished,
        game: expected.roundNewData.game,
      });
      expect(result).toStrictEqual(expected.roundNewData);
    });

  });
});