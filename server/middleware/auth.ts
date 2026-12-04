import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.ts';
import { User, type UserDocument, type UserRole } from '../models/index.ts';
import { AppError } from './errorHandler.ts';

export const AUTH_COOKIE_NAME = 'farmease_session';
const JWT_EXPIRES_IN = '7d';
const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface AuthTokenPayload extends JwtPayload {
  sub: string;
  roles: UserRole[];
  primaryRole: UserRole;
}

export interface AuthenticatedRequest extends Request {
  authUser?: UserDocument;
}

export interface SerializedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  farmName: string;
  bio: string;
  primaryRole: UserRole;
  roles: UserRole[];
  rating: number | null;
  reviewCount: number;
  joinedYear: number;
  createdAt: Date;
  updatedAt: Date;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (
    !secret ||
    secret.startsWith('replace-with-') ||
    (isProd && secret.length < 32)
  ) {
    throw new AppError(
      'Authentication service is not configured with a valid JWT_SECRET.',
      503,
      'AUTH_UNCONFIGURED'
    );
  }

  return secret;
}

export function getBaseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
}

export function signAuthToken(user: {
  _id: unknown;
  roles: UserRole[];
  primaryRole: UserRole;
}): string {
  const secret = getJwtSecret();
  return jwt.sign(
    {
      sub: String(user._id),
      roles: user.roles,
      primaryRole: user.primaryRole,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: JWT_EXPIRES_IN,
    }
  );
}

export function serializeUser(user: UserDocument): SerializedUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    location: user.location,
    farmName: user.farmName,
    bio: user.bio,
    primaryRole: user.primaryRole,
    roles: [...user.roles],
    rating: user.rating ?? null,
    reviewCount: user.reviewCount ?? 0,
    joinedYear: user.joinedYear,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function getAuthUser(req: Request): UserDocument {
  const user = (req as AuthenticatedRequest).authUser;
  if (!user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }
  return user;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME] as unknown;
    if (typeof token !== 'string' || token.trim().length === 0) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      return;
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, getJwtSecret(), {
        algorithms: ['HS256'],
      }) as AuthTokenPayload;
    } catch {
      clearAuthCookie(res);
      next(
        new AppError(
          'Authentication session is invalid or expired.',
          401,
          'INVALID_SESSION'
        )
      );
      return;
    }

    if (!decoded?.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
      clearAuthCookie(res);
      next(
        new AppError(
          'Authentication session is invalid.',
          401,
          'INVALID_SESSION'
        )
      );
      return;
    }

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

    const user = await User.findById(decoded.sub);
    if (!user) {
      clearAuthCookie(res);
      next(
        new AppError(
          'Account not found or session no longer valid.',
          401,
          'UNAUTHORIZED'
        )
      );
      return;
    }

    (req as AuthenticatedRequest).authUser = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME] as unknown;
    if (typeof token !== 'string' || token.trim().length === 0) {
      next();
      return;
    }

    if (!isDatabaseConnected()) {
      next();
      return;
    }

    try {
      const decoded = jwt.verify(token, getJwtSecret(), {
        algorithms: ['HS256'],
      }) as AuthTokenPayload;
      if (decoded?.sub && mongoose.Types.ObjectId.isValid(decoded.sub)) {
        const user = await User.findById(decoded.sub);
        if (user) {
          (req as AuthenticatedRequest).authUser = user;
        }
      }
    } catch {
      // Ignore invalid/expired token on optional-auth public routes
    }

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).authUser;
    if (!user) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      return;
    }

    const hasRole = user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      next(
        new AppError(
          'Forbidden: you do not have permission to perform this action.',
          403,
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}
