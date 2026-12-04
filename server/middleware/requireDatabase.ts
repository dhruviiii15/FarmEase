import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/db.ts';
import { AppError } from './errorHandler.ts';

export function requireDatabase(
  _req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!isDatabaseConnected()) {
    next(
      new AppError(
        'Database service is unavailable. Please configure a live MongoDB Atlas connection.',
        503,
        'DATABASE_UNAVAILABLE'
      )
    );
    return;
  }
  next();
}
