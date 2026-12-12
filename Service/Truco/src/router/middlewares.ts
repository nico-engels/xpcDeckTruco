import { Request, Response, NextFunction } from 'express';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  req.log.info(`[Req] ${req.method} ${req.originalUrl}`);

  next();
}