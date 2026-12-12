import { BaseRepository } from "@app/repository/base-repository";
import { rounds } from "@app/repository/round";

export interface games {
  id?: number;
  player1: string;
  player2: string;
  player1Score: number;
  player2Score: number;
  startPlay?: Date;
  lastPlay?: Date;
  endPlay?: Date;
  rounds?: rounds[];
  winnerPlayer?: string;
}

export abstract class GameRepository extends BaseRepository {
  public abstract getGameById(gameId: number): Promise<games | null>;
  public abstract createGame(game: games): Promise<games>;
  public abstract updateGame(game: games): Promise<games>;
  public abstract listGamesByUsername(username: string): Promise<games[]>;
};