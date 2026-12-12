import { DataSource } from "typeorm";

import { makeTypeOrmSqliteConnection } from '@app/repository/typeorm-data-source';
import { gamesModel } from "@app/repository/typeorm-game-model";
import { fromDatabase as fromDatabaseRound } from "@app/repository/typeorm-round";
import { GameRepository, games } from "@app/repository/game";
import { Logger } from '@app/util/logger';

export function fromDatabase(model: gamesModel): games {
  return {
    id: model.id,
    player1: model.player1!,
    player2: model.player2!,
    player1Score: model.player1Score!,
    player2Score: model.player2Score!,
    startPlay: model.startPlay!,
    lastPlay: model.lastPlay,
    endPlay: model.endPlay,
    rounds: model.rounds?.map(fromDatabaseRound),
    winnerPlayer: model.winnerPlayer,
  };
}

export class TypeOrmGameRepository extends GameRepository {
  private dataSource: DataSource;

  constructor(private logger: Logger) {
    super();
    this.dataSource = makeTypeOrmSqliteConnection(logger);
  }

  public async getGameById(gameId: number): Promise<games | null> {
    const result = await this.dataSource.getRepository(gamesModel).findOne({
      where: { id: gameId },
      relations: {
        rounds: {
          game: true,
        },
      }
    });

    return result ? fromDatabase(result) : null;
  }

  public async createGame(game: games): Promise<games> {
    return await this.dataSource.getRepository(gamesModel).save(game);
  }

  public async updateGame(game: games): Promise<games> {
    return await this.dataSource.getRepository(gamesModel).save(game);
  }

  public async listGamesByUsername(username: string): Promise<games[]> {
    let result: gamesModel[];

    result = await this.dataSource.getRepository(gamesModel).find({
      where: [{ player1: username }, { player2: username }],
    });

    return result.map(fromDatabase);
  }

  public async initializeDbEngine(): Promise<void> {
    if (!this.dataSource.isInitialized) {
      await this.dataSource.initialize();
    }
  }
};