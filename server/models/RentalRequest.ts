import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';
import { isValidIsoDate, parseIsoDateUtcMidnight } from '../utils/dates.ts';

export type RentalStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'cancelled'
  | 'completed';

export const RENTAL_STATUSES: readonly RentalStatus[] = [
  'pending',
  'approved',
  'declined',
  'cancelled',
  'completed',
] as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface IRentalRequest {
  seedKey?: string;
  equipment: Types.ObjectId;
  renter: Types.ObjectId;
  owner: Types.ObjectId;
  startDate: string;
  endDate: string;
  startDateUtc: Date;
  endDateExclusiveUtc: Date;
  days: number;
  dailyRateSnapshot: number;
  totalPrice: number;
  status: RentalStatus;
  message: string;
  bookingVersion: number;
  approvedAt: Date | null;
  declinedAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: Types.ObjectId | null;
  returnRequestedByRenterAt: Date | null;
  completedAt: Date | null;
  completedByAdminOverride: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type RentalRequestDocument = HydratedDocument<IRentalRequest>;

const rentalRequestSchema = new Schema<IRentalRequest>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    equipment: {
      type: Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Equipment reference is required.'],
    },
    renter: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Renter reference is required.'],
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required.'],
    },
    startDate: {
      type: String,
      required: [true, 'Rental start date is required.'],
      validate: {
        validator: (value: string) => isValidIsoDate(value),
        message: 'Start date must be a valid YYYY-MM-DD calendar date.',
      },
    },
    endDate: {
      type: String,
      required: [true, 'Rental end date is required.'],
      validate: {
        validator: (value: string) => isValidIsoDate(value),
        message: 'End date must be a valid YYYY-MM-DD calendar date.',
      },
    },
    startDateUtc: {
      type: Date,
      required: [true, 'Normalized startDateUtc is required.'],
    },
    endDateExclusiveUtc: {
      type: Date,
      required: [true, 'Normalized endDateExclusiveUtc is required.'],
    },
    days: {
      type: Number,
      required: [true, 'Rental duration in days is required.'],
      min: [1, 'Rental duration must be at least 1 day.'],
      max: [365, 'Rental duration cannot exceed 365 days.'],
      validate: {
        validator: Number.isInteger,
        message: 'Rental days must be a whole number.',
      },
    },
    dailyRateSnapshot: {
      type: Number,
      required: [true, 'Daily rate snapshot is required.'],
      min: [1, 'Daily rate must be at least 1.'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required.'],
      min: [1, 'Total price must be at least 1.'],
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: RENTAL_STATUSES,
        message: 'Invalid rental status.',
      },
      default: 'pending',
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Rental message cannot exceed 1000 characters.'],
    },
    bookingVersion: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Booking version cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Booking version must be an integer.',
      },
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    declinedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    returnRequestedByRenterAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    completedByAdminOverride: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

rentalRequestSchema.path('renter').validate(function (value: Types.ObjectId) {
  const doc = this as unknown as Partial<IRentalRequest>;
  return !(doc.owner && value && value.equals(doc.owner));
}, 'Owners cannot rent their own equipment.');

rentalRequestSchema.path('endDate').validate(function (value: string) {
  const doc = this as unknown as Partial<IRentalRequest>;
  if (!doc.startDate || !isValidIsoDate(doc.startDate) || !isValidIsoDate(value)) {
    return true;
  }
  return (
    parseIsoDateUtcMidnight(value).getTime() >
    parseIsoDateUtcMidnight(doc.startDate).getTime()
  );
}, 'End date must be after start date.');

rentalRequestSchema.path('days').validate(function (value: number) {
  const doc = this as unknown as Partial<IRentalRequest>;
  if (
    !doc.startDate ||
    !doc.endDate ||
    !isValidIsoDate(doc.startDate) ||
    !isValidIsoDate(doc.endDate)
  ) {
    return true;
  }
  const diffMs =
    parseIsoDateUtcMidnight(doc.endDate).getTime() -
    parseIsoDateUtcMidnight(doc.startDate).getTime();
  if (diffMs <= 0) return true;
  return value === Math.round(diffMs / MS_PER_DAY);
}, 'Rental days must match the half-open date span.');

rentalRequestSchema.path('startDateUtc').default(function (this: Partial<IRentalRequest>) {
  return this.startDate && isValidIsoDate(this.startDate)
    ? parseIsoDateUtcMidnight(this.startDate)
    : undefined;
});

rentalRequestSchema.path('endDateExclusiveUtc').default(function (this: Partial<IRentalRequest>) {
  return this.endDate && isValidIsoDate(this.endDate)
    ? parseIsoDateUtcMidnight(this.endDate)
    : undefined;
});

rentalRequestSchema.pre('validate', function () {
  if (this.renter && this.owner && this.renter.equals(this.owner)) {
    this.invalidate('renter', 'Owners cannot rent their own equipment.');
  }

  if (this.startDate && isValidIsoDate(this.startDate)) {
    this.startDateUtc = parseIsoDateUtcMidnight(this.startDate);
  }
  if (this.endDate && isValidIsoDate(this.endDate)) {
    this.endDateExclusiveUtc = parseIsoDateUtcMidnight(this.endDate);
  }

  if (this.startDateUtc && this.endDateExclusiveUtc) {
    const diffMs = this.endDateExclusiveUtc.getTime() - this.startDateUtc.getTime();
    if (diffMs <= 0) {
      this.invalidate('endDate', 'End date must be after start date.');
    } else {
      const expectedDays = Math.round(diffMs / MS_PER_DAY);
      if (this.days !== undefined && this.days !== expectedDays) {
        this.invalidate(
          'days',
          `Rental days (${this.days}) must match half-open date span (${expectedDays}).`
        );
      }
    }
  }
});

rentalRequestSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
rentalRequestSchema.index({
  equipment: 1,
  status: 1,
  startDateUtc: 1,
  endDateExclusiveUtc: 1,
});
rentalRequestSchema.index({ renter: 1, createdAt: -1 });
rentalRequestSchema.index({ owner: 1, status: 1, createdAt: -1 });

export const RentalRequest: Model<IRentalRequest> =
  (mongoose.models.RentalRequest as Model<IRentalRequest> | undefined) ||
  mongoose.model<IRentalRequest>('RentalRequest', rentalRequestSchema);
