import { GameRepository } from '@app/repository/game';
import { Logger } from '@app/util/logger';
import {
  GameErrorCodes,
  InfoGameInput,
  InfoGameResult,
  ListActiveGamesInput as ListGamesInput,
  ListActiveGamesResult as ListGamesResult,
  NewGameInput,
  NewGameResult
} from "@usecase/game-interfaces";
import { UsecaseError } from '@usecase/usecase-error';
import { RoundUsecase } from '@app/usecase/round-usecase';

export class GameError extends UsecaseError<GameErrorCodes> {};

export class GameUsecase
{
  constructor(
    private repo: GameRepository,
    private roundUsecase: RoundUsecase,
    private logger: Logger,
  ) {}

  public async infoGame(input: InfoGameInput): Promise<InfoGameResult> {
    const { token: { username: tokenUsername, gameId: tokenGameId }, gameId } = input;

    const game = await this.repo.getGameById(gameId);

    if (!game) {
      this.logger.error(`GameId ${gameId} not found`);
      throw new GameError(GameErrorCodes.NOT_FOUND, "not found");
    }

    let player1 = game.player1;
    let player1Score = game.player1Score;
    let player2 = game.player2;
    let player2Score = game.player2Score;
    let readonly = false;

    if (tokenUsername === game.player2) {
      [player1, player2] = [player2, player1];
      [player1Score, player2Score] = [player2Score, player1Score];
    }

    if (
      (tokenUsername !== game.player1 && tokenUsername !== game.player2) ||
      (tokenGameId && tokenGameId !== gameId)
    ) {
      readonly = true;
    }

    return {
      id: game.id,
      player1,
      player1Score,
      player2,
      player2Score,
      readonly,
      startPlay: game.startPlay,
      lastPlay: game.lastPlay,
      lastRoundId: game.rounds?.at(-1)?.id,
      lastRoundSeq: game.rounds?.at(-1)?.seq,
      endPlay: game.endPlay,
      winnerPlayer: game.winnerPlayer,
    };
  }

  public async newGame(input: NewGameInput): Promise<NewGameResult> {
    const { token: { username }, opponentUsername } = input;

    if (opponentUsername === username) {
      this.logger.error(`new game with same user ${opponentUsername}`);
      throw new GameError(GameErrorCodes.NEW_GAME_WITH_ITSELF, 'Username cannot reference itself!');
    }

    const game = await this.repo.createGame({
      player1: username,
      player2: opponentUsername,
      player1Score: 0,
      player2Score: 0,
      startPlay: new Date(),
    });

    const round = await this.roundUsecase.newRound(game, 1);

    this.logger.info(`New game ${game.id} created.`);

    return {
      id: game.id,
      startRoundId: round.id,
      player1Cards: round.player1Cards,
      trumpCard: round.trumpCard,
    };
  }

  public async listGames(input: ListGamesInput): Promise<ListGamesResult> {
    const { token: { username } } = input;

    const games = await this.repo.listGamesByUsername(username);

    const gameFmt: {
      id: number;
      player1: string;
      player1Score: number;
      player2: string;
      player2Score: number;
      startPlay?: Date;
      endPlay?: Date;
    }[] = [];

    for (const g of games) {
      gameFmt.push({
        id: g.id!,
        player1: g.player1,
        player1Score: g.player1Score,
        player2: g.player2,
        player2Score: g.player2Score,
        startPlay: g.startPlay,
        ...g.endPlay && { endPlay: g.endPlay},
      });
    }

    return {
      gamesCount: gameFmt.length,
      games: gameFmt,
    };
  }
}