import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  getAuthUser,
  requireAuth,
  serializeUser,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { type UserRole } from '../models/index.ts';
import {
  validateOptionalString,
  validateRequiredString,
} from '../utils/validation.ts';

function asBodyObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', 400, 'INVALID_BODY');
  }
  return body as Record<string, unknown>;
}

const PROTECTED_PROFILE_FIELDS = [
  'roles',
  'passwordHash',
  'passwordResetTokenHash',
  'passwordResetExpiresAt',
  'rating',
  'reviewCount',
  'seedKey',
  '_id',
  'id',
];

export const profileRouter = Router();

profileRouter.get('/', requireAuth, (req: Request, res: Response): void => {
  const user = getAuthUser(req);
  res.json({
    user: serializeUser(user),
  });
});

function applyPrimaryRoleChange(
  user: ReturnType<typeof getAuthUser>,
  rawRole: unknown
): boolean {
  if (rawRole === 'admin') {
    throw new AppError(
      'Admin role cannot be self-assigned.',
      403,
      'FORBIDDEN'
    );
  }
  if (rawRole !== 'farmer' && rawRole !== 'owner') {
    throw new AppError(
      'Primary role must be either "farmer" or "owner".',
      400,
      'VALIDATION_ERROR'
    );
  }
  if (!user.roles.includes(rawRole)) {
    throw new AppError(
      'You must enable owner access before switching primaryRole to owner.',
      403,
      'FORBIDDEN'
    );
  }
  if (user.primaryRole !== rawRole) {
    user.primaryRole = rawRole;
    return true;
  }
  return false;
}

profileRouter.patch(
  '/',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthUser(req);
      const body = asBodyObject(req.body);

      for (const field of PROTECTED_PROFILE_FIELDS) {
        if (field in body) {
          throw new AppError(
            `Forbidden: field "${field}" cannot be modified via profile update.`,
            403,
            'FORBIDDEN'
          );
        }
      }

      if (body.fullName !== undefined) {
        user.fullName = validateRequiredString(body.fullName, 2, 100, 'Full name');
      }
      if (body.phone !== undefined) {
        user.phone = validateOptionalString(body.phone, 30, 'Phone number') ?? '';
      }
      if (body.location !== undefined) {
        user.location = validateOptionalString(body.location, 120, 'Location') ?? '';
      }
      if (body.farmName !== undefined) {
        user.farmName = validateOptionalString(body.farmName, 120, 'Farm name') ?? '';
      }
      if (body.bio !== undefined) {
        user.bio = validateOptionalString(body.bio, 1000, 'Bio') ?? '';
      }

      let roleChanged = false;
      if (body.primaryRole !== undefined) {
        roleChanged = applyPrimaryRoleChange(user, body.primaryRole);
      }

      await user.save();

      if (roleChanged) {
        setAuthCookie(res, signAuthToken(user));
      }

      res.json({
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

profileRouter.patch(
  '/primary-role',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthUser(req);
      const body = asBodyObject(req.body);
      const roleChanged = applyPrimaryRoleChange(user, body.primaryRole);

      if (roleChanged) {
        await user.save();
        setAuthCookie(res, signAuthToken(user));
      }

      res.json({
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

profileRouter.post(
  '/enable-owner',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthUser(req);
      const body =
        req.body === undefined || req.body === null
          ? {}
          : asBodyObject(req.body);

      if ('roles' in body || body.primaryRole === 'admin') {
        throw new AppError(
          'Admin or arbitrary roles cannot be self-assigned.',
          403,
          'FORBIDDEN'
        );
      }

      if (body.farmName !== undefined) {
        user.farmName = validateOptionalString(body.farmName, 120, 'Farm name') ?? '';
      }
      if (body.phone !== undefined) {
        user.phone = validateOptionalString(body.phone, 30, 'Phone number') ?? '';
      }
      if (body.location !== undefined) {
        user.location = validateOptionalString(body.location, 120, 'Location') ?? '';
      }

      const nextRoles = new Set<UserRole>(user.roles);
      nextRoles.add('farmer');
      nextRoles.add('owner');
      user.roles = Array.from(nextRoles);

      if (body.primaryRole !== undefined) {
        if (body.primaryRole !== 'farmer' && body.primaryRole !== 'owner') {
          throw new AppError(
            'Primary role must be either "farmer" or "owner".',
            400,
            'VALIDATION_ERROR'
          );
        }
        user.primaryRole = body.primaryRole;
      } else {
        user.primaryRole = 'owner';
      }

      await user.save();
      setAuthCookie(res, signAuthToken(user));

      res.json({
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);
