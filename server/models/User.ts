import mongoose, { type HydratedDocument, type Model, Schema } from 'mongoose';

export type UserRole = 'farmer' | 'owner' | 'admin';

export const USER_ROLES: readonly UserRole[] = ['farmer', 'owner', 'admin'] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface IUser {
  seedKey?: string;
  fullName: string;
  email: string;
  passwordHash: string;
  phone: string;
  location: string;
  farmName: string;
  bio: string;
  primaryRole: UserRole;
  roles: UserRole[];
  rating: number | null;
  reviewCount: number;
  joinedYear: number;
  passwordResetTokenHash: string | null;
  passwordResetExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

function sanitizeUserTransform(_doc: unknown, ret: Record<string, unknown>) {
  delete ret.passwordHash;
  delete ret.passwordResetTokenHash;
  delete ret.passwordResetExpiresAt;
  delete ret.__v;
  return ret;
}

const userSchema = new Schema<IUser>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters.'],
      maxlength: [100, 'Full name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address is too long.'],
      validate: {
        validator: (value: string) => EMAIL_RE.test(value),
        message: 'Please provide a valid email address.',
      },
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required.'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Phone number cannot exceed 30 characters.'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Location cannot exceed 120 characters.'],
    },
    farmName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Farm name cannot exceed 120 characters.'],
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Bio cannot exceed 1000 characters.'],
    },
    primaryRole: {
      type: String,
      required: true,
      enum: {
        values: USER_ROLES,
        message: 'Invalid primary user role.',
      },
      default: 'farmer',
    },
    roles: {
      type: [String],
      enum: {
        values: USER_ROLES,
        message: 'Invalid user role.',
      },
      default: ['farmer'],
      validate: {
        validator: (value: string[]) => Array.isArray(value) && value.length > 0,
        message: 'User must have at least one role.',
      },
    },
    rating: {
      type: Number,
      default: null,
      min: [0, 'Rating cannot be negative.'],
      max: [5, 'Rating cannot exceed 5.'],
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: [0, 'Review count cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Review count must be a whole number.',
      },
    },
    joinedYear: {
      type: Number,
      default: () => new Date().getUTCFullYear(),
      min: [1990, 'Joined year is out of range.'],
      max: [2100, 'Joined year is out of range.'],
      validate: {
        validator: Number.isInteger,
        message: 'Joined year must be a whole number.',
      },
    },
    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeUserTransform },
    toObject: { transform: sanitizeUserTransform },
  }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
userSchema.index({ location: 1 });

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser> | undefined) ||
  mongoose.model<IUser>('User', userSchema);
