import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code?: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function apiNotFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  });
}

interface ErrorLike {
  name?: string;
  message?: string;
  code?: number | string;
  status?: number;
  statusCode?: number;
  errors?: Record<string, { message?: string }>;
  keyValue?: Record<string, unknown>;
  type?: string;
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  void _next;
  if (res.headersSent) {
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  const candidate = (typeof err === 'object' && err !== null ? err : {}) as ErrorLike;

  // Invalid JSON payload from express.json()
  if (candidate.type === 'entity.parse.failed' || (err instanceof SyntaxError && candidate.status === 400)) {
    res.status(400).json({
      error: 'Invalid JSON request payload.',
    });
    return;
  }

  // Mongoose schema validation error
  if (candidate.name === 'ValidationError' && candidate.errors) {
    const messages = Object.values(candidate.errors)
      .map((item) => item?.message)
      .filter((msg): msg is string => Boolean(msg));
    res.status(400).json({
      error: messages[0] || 'Validation failed.',
      details: messages,
    });
    return;
  }

  // Mongoose invalid ObjectId / cast error
  if (candidate.name === 'CastError') {
    res.status(400).json({
      error: 'Invalid resource identifier format.',
    });
    return;
  }

  // MongoDB duplicate key error
  if (candidate.code === 11000) {
    const duplicateFields = candidate.keyValue ? Object.keys(candidate.keyValue) : [];
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'value';
    res.status(409).json({
      error: `A record with this ${fieldLabel} already exists.`,
    });
    return;
  }

  // JWT errors
  if (candidate.name === 'JsonWebTokenError' || candidate.name === 'TokenExpiredError') {
    res.status(401).json({
      error: 'Authentication session is invalid or expired.',
    });
    return;
  }

  // Multer file upload errors
  if (candidate.name === 'MulterError') {
    res.status(400).json({
      error: candidate.message || 'File upload validation failed.',
    });
    return;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error('[FarmEase Error]', err);
  } else {
    console.error('[FarmEase Error]', candidate.message || 'Unexpected server error');
  }

  const statusCode =
    typeof candidate.statusCode === 'number' && candidate.statusCode >= 400 && candidate.statusCode < 600
      ? candidate.statusCode
      : 500;

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal server error.' : candidate.message || 'Request failed.',
  });
};
