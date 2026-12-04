import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  clearAuthCookie,
  getAuthUser,
  getJwtSecret,
  requireAuth,
  serializeUser,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import {
  loginRateLimiter,
  passwordResetRateLimiter,
  registerRateLimiter,
} from '../middleware/rateLimit.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import { User, type UserRole } from '../models/index.ts';
import {
  normalizeAndValidateEmail,
  validateOptionalString,
  validatePasswordInput,
  validateRequiredString,
} from '../utils/validation.ts';

const BCRYPT_SALT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
// Pre-computed bcrypt hash for constant-time login comparison when account does not exist
const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu673kN8zS7q7N5K6sJ4p2V1yL0G3B7dO';

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function asBodyObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', 400, 'INVALID_BODY');
  }
  return body as Record<string, unknown>;
}

function resolveRegistrationRoles(body: Record<string, unknown>): {
  primaryRole: UserRole;
  roles: UserRole[];
} {
  const rawRoles = body.roles;
  if (rawRoles !== undefined) {
    if (!Array.isArray(rawRoles)) {
      throw new AppError('Invalid roles field.', 400, 'VALIDATION_ERROR');
    }
    for (const entry of rawRoles) {
      if (entry === 'admin') {
        throw new AppError('Admin role cannot be self-assigned.', 403, 'FORBIDDEN');
      }
      if (entry !== 'farmer' && entry !== 'owner') {
        throw new AppError('Invalid role requested.', 400, 'VALIDATION_ERROR');
      }
    }
  }

  const requestedRole =
    body.primaryRole ?? body.accountType ?? body.role ?? 'farmer';

  if (requestedRole === 'admin') {
    throw new AppError('Admin role cannot be self-assigned.', 403, 'FORBIDDEN');
  }

  if (requestedRole !== 'farmer' && requestedRole !== 'owner') {
    throw new AppError(
      'Registration role must be either "farmer" or "owner".',
      400,
      'VALIDATION_ERROR'
    );
  }

  const wantsOwner =
    requestedRole === 'owner' ||
    (Array.isArray(rawRoles) && rawRoles.includes('owner'));

  if (wantsOwner) {
    return {
      primaryRole: 'owner',
      roles: ['farmer', 'owner'],
    };
  }

  return {
    primaryRole: 'farmer',
    roles: ['farmer'],
  };
}

export const authRouter = Router();

authRouter.post(
  '/register',
  registerRateLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = asBodyObject(req.body);
      // Ensure JWT signing secret is available before persisting a new account
      getJwtSecret();

      const fullName = validateRequiredString(body.fullName, 2, 100, 'Full name');
      const email = normalizeAndValidateEmail(body.email);
      const password = validatePasswordInput(body.password, 'Password');
      const phone = validateOptionalString(body.phone, 30, 'Phone number') ?? '';
      const location = validateOptionalString(body.location, 120, 'Location') ?? '';
      const farmName = validateOptionalString(body.farmName, 120, 'Farm name') ?? '';
      const bio = validateOptionalString(body.bio, 1000, 'Bio') ?? '';

      const { primaryRole, roles } = resolveRegistrationRoles(body);

      const existing = await User.exists({ email });
      if (existing) {
        throw new AppError(
          'An account with this email address already exists.',
          409,
          'EMAIL_ALREADY_EXISTS'
        );
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

      const user = await User.create({
        fullName,
        email,
        passwordHash,
        phone,
        location,
        farmName,
        bio,
        primaryRole,
        roles,
        rating: null,
        reviewCount: 0,
        joinedYear: new Date().getUTCFullYear(),
      });

      const token = signAuthToken(user);
      setAuthCookie(res, token);

      res.status(201).json({
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/login',
  loginRateLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = asBodyObject(req.body);
      getJwtSecret();

      const email = normalizeAndValidateEmail(body.email);
      if (
        typeof body.password !== 'string' ||
        body.password.length === 0 ||
        body.password.length > 128
      ) {
        throw new AppError('Password is required.', 400, 'VALIDATION_ERROR');
      }

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        await bcrypt.compare(body.password, DUMMY_PASSWORD_HASH);
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const passwordMatches = await bcrypt.compare(body.password, user.passwordHash);
      if (!passwordMatches) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const token = signAuthToken(user);
      setAuthCookie(res, token);

      res.json({
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/logout', (_req: Request, res: Response): void => {
  clearAuthCookie(res);
  res.json({
    ok: true,
    message: 'Signed out successfully.',
  });
});

authRouter.get('/me', requireAuth, (req: Request, res: Response): void => {
  const user = getAuthUser(req);
  res.json({
    user: serializeUser(user),
  });
});

authRouter.post(
  '/forgot-password',
  passwordResetRateLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = asBodyObject(req.body);
      const email = normalizeAndValidateEmail(body.email);

      const user = await User.findOne({ email }).select(
        '+passwordResetTokenHash +passwordResetExpiresAt'
      );

      if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        user.passwordResetTokenHash = hashResetToken(rawToken);
        user.passwordResetExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
        await user.save();
      }

      // Uniform response regardless of whether an account exists for the email
      res.json({
        ok: true,
        message:
          'If an account with that email exists, password reset instructions have been prepared.',
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/reset-password',
  passwordResetRateLimiter,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = asBodyObject(req.body);
      const rawToken = validateRequiredString(body.token, 16, 256, 'Reset token');
      const newPassword = validatePasswordInput(
        body.newPassword ?? body.password,
        'New password'
      );

      const tokenHash = hashResetToken(rawToken);

      const user = await User.findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
      }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt');

      if (!user) {
        throw new AppError(
          'Password reset token is invalid or has expired.',
          400,
          'INVALID_RESET_TOKEN'
        );
      }

      user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
      user.passwordResetTokenHash = null;
      user.passwordResetExpiresAt = null;
      await user.save();

      clearAuthCookie(res);

      res.json({
        ok: true,
        message: 'Password has been reset successfully. Please sign in with your new password.',
      });
    } catch (err) {
      next(err);
    }
  }
);
