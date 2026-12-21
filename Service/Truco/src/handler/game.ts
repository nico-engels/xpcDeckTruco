import { Request, Response } from 'express';

import { GameController } from '@app/controller/game';
import { TypeOrmGameRepository } from '@app/repository/typeorm-game';
import { TypeOrmRoundRepository } from '@app/repository/typeorm-round';
import { PinoLogger } from '@app/util/logger';
import { GameUsecase } from '@usecase/game-usecase';
import { RoundUsecase } from '@usecase/round-usecase';
import { RandomTrucoUsecase } from '@usecase/random-truco-usecase';

export class GameHandler
{
  private async buildControler(req: Request): Promise<GameController> {
    const logger = new PinoLogger(req.log);
    const repo = new TypeOrmGameRepository(logger);
    const roundRepo = new TypeOrmRoundRepository(logger);
    const randomEngine = new RandomTrucoUsecase();
    const roundUsecase = new RoundUsecase(roundRepo, repo, randomEngine, logger);
    const usecase = new GameUsecase(repo, roundUsecase, logger);
    const controller = new GameController(usecase, logger);

    await repo.initializeDbEngine();
    await roundRepo.initializeDbEngine();

    return controller;
  }

  public newGame(): (req: Request, res: Response) => Promise<void> {
    return async (req: Request, res: Response): Promise<void> => {
      const controller = await this.buildControler(req);

      await controller.newGame(req, res);
    };
  }

  public infoGame(): (req: Request, res: Response) => Promise<void> {
    return async (req: Request, res: Response): Promise<void> => {
      const controller = await this.buildControler(req);

      await controller.infoGame(req, res);
    };
  }

  public listGames(): (req: Request, res: Response) => Promise<void> {
    return async (req: Request, res: Response): Promise<void> => {
      const controller = await this.buildControler(req);

      await controller.listGames(req, res);
    };
  }
}