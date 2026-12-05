import type { NextFunction, Request, Response } from 'express';
import { connectDatabase } from '../config/db.ts';
import { AppError } from './errorHandler.ts';

/**
 * Middleware that ensures a live MongoDB Atlas connection exists before
 * allowing database-dependent routes to proceed.
 *
 * Rather than only inspecting readyState (which may be 'connecting' on a
 * cold-start Vercel instance), this awaits the module-scoped connection
 * promise that connectDatabase() caches after the first call. On a warm
 * instance the promise is already resolved, so the await returns in the
 * same microtask. On a cold start the first request waits for Atlas to
 * accept the connection, then proceeds. No new connection is ever created
 * here — connectDatabase() always returns the same cached promise.
 */
export async function requireDatabase(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const conn = await connectDatabase();
    if (!conn) {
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
  } catch {
    next(
      new AppError(
        'Database service is unavailable.',
        503,
        'DATABASE_UNAVAILABLE'
      )
    );
  }
}
