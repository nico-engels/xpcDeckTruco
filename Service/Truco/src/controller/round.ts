import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { create, StructError } from 'superstruct';

import { reqToInputSchema } from '@app/util';
import { Logger } from '@app/util/logger';
import { RoundError, RoundUsecase } from '@app/usecase/round-usecase';
import {
  AllRoundsInputSchema,
  FinishRoundInputSchema,
  LastRoundInputSchema,
  RoundErrorCodes
} from '@app/usecase/round-interfaces';

export class RoundController
{
  constructor(
    private usecase: RoundUsecase,
    private logger: Logger,
  ) {}

  public async finishRound(req: Request, res: Response) {
    try {
      const data = create(reqToInputSchema(req), FinishRoundInputSchema);
      const result = await this.usecase.finishRound(data);

      res.status(StatusCodes.OK)
         .json({
           status: 'success',
           data: result,
         })
         .end();

    } catch (error) {
      this.handleErrorToResponse(error, res);
    }
  }

  public async allRounds(req: Request, res: Response) {
    try {
      const data = create(reqToInputSchema(req), AllRoundsInputSchema);
      const result = await this.usecase.allRounds(data);

      res.status(StatusCodes.OK)
          .json({
            status: 'success',
            data: result,
          })
          .end();

    } catch (error) {
      this.handleErrorToResponse(error, res);
    }
  }

  public async lastRound(req: Request, res: Response) {
    try {
      const data = create(reqToInputSchema(req), LastRoundInputSchema);
      const result = await this.usecase.lastRound(data);

      res.status(StatusCodes.OK)
         .json({
           status: 'success',
           data: result,
         })
         .end();

    } catch (error) {
      this.handleErrorToResponse(error, res);
    }
  }

  private mapDomainErrorToStatusCode(code: string): StatusCodes {
    const mapError: Record<string, StatusCodes> = {
      [RoundErrorCodes.BUSINESS]: StatusCodes.CONFLICT,
      [RoundErrorCodes.FORBIDDEN]: StatusCodes.FORBIDDEN,
      [RoundErrorCodes.NOT_FOUND]: StatusCodes.NOT_FOUND,
    };

    return mapError[code] ?? StatusCodes.INTERNAL_SERVER_ERROR;
  }

  private handleErrorToResponse(error: unknown, res: Response): void {
    if (error instanceof RoundError) {
      const status = this.mapDomainErrorToStatusCode(error.code);
      res.status(status);
      if (error.message)
        res.json({
          status: 'error',
          data: {
            message: error.message,
          },
        });

      res.end();

      return;
    }

    if (error instanceof StructError) {
      this.logger.error(`error in validation '${error.message}'`);
      res.status(StatusCodes.BAD_REQUEST).json({
        status: 'error',
        data: {
          message: 'input validation error',
        },
      }).end();

      return;
    }

    if (error instanceof Error) {
      this.logger.error(`unhandled error exception:\n${JSON.stringify(error, Object.getOwnPropertyNames(error))}`);
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).end();

      return;
    }

    this.logger.error('unhandled error exception');
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).end();
  }

}
