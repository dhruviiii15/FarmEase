import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';
import { isValidIsoDate } from '../utils/dates.ts';

export type EquipmentCategory =
  | 'Tractors'
  | 'Harvesters'
  | 'Seed Drills'
  | 'Cultivators'
  | 'Irrigation'
  | 'Other Tools';

export const EQUIPMENT_CATEGORIES: readonly EquipmentCategory[] = [
  'Tractors',
  'Harvesters',
  'Seed Drills',
  'Cultivators',
  'Irrigation',
  'Other Tools',
] as const;

export type EquipmentStatus = 'available' | 'maintenance';

export const EQUIPMENT_STATUSES: readonly EquipmentStatus[] = [
  'available',
  'maintenance',
] as const;

export interface IEquipmentImage {
  url: string;
  publicId?: string | null;
}

export interface IEquipment {
  seedKey?: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  pricePerDay: number;
  location: string;
  availability: EquipmentStatus;
  images: IEquipmentImage[];
  owner: Types.ObjectId;
  rating: number | null;
  reviewCount: number;
  year: number;
  postedDate: string;
  popular: boolean;
  bookingVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export type EquipmentDocument = HydratedDocument<IEquipment>;

const HTTP_URL_RE = /^https?:\/\/.+/i;

const equipmentImageSchema = new Schema<IEquipmentImage>(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required.'],
      trim: true,
      validate: {
        validator: (value: string) => HTTP_URL_RE.test(value),
        message: 'Image URL must begin with http:// or https://.',
      },
    },
    publicId: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { _id: false }
);

const equipmentSchema = new Schema<IEquipment>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Equipment name is required.'],
      trim: true,
      minlength: [3, 'Equipment name must be at least 3 characters.'],
      maxlength: [140, 'Equipment name cannot exceed 140 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Equipment category is required.'],
      enum: {
        values: EQUIPMENT_CATEGORIES,
        message: 'Invalid equipment category.',
      },
    },
    description: {
      type: String,
      required: [true, 'Equipment description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters.'],
      maxlength: [3000, 'Description cannot exceed 3000 characters.'],
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Daily rental price is required.'],
      min: [1, 'Daily price must be at least 1.'],
      max: [100000, 'Daily price cannot exceed 100,000.'],
    },
    location: {
      type: String,
      required: [true, 'Equipment location is required.'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters.'],
      maxlength: [120, 'Location cannot exceed 120 characters.'],
    },
    availability: {
      type: String,
      required: true,
      enum: {
        values: EQUIPMENT_STATUSES,
        message: 'Invalid equipment availability status.',
      },
      default: 'available',
    },
    images: {
      type: [equipmentImageSchema],
      default: [],
      validate: {
        validator: (value: IEquipmentImage[]) =>
          Array.isArray(value) && value.length >= 1 && value.length <= 3,
        message: 'Equipment must have between 1 and 3 images.',
      },
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Equipment owner is required.'],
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
    year: {
      type: Number,
      required: [true, 'Manufacturing year is required.'],
      min: [1950, 'Year must be 1950 or later.'],
      max: [2100, 'Year cannot exceed 2100.'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be a whole number.',
      },
    },
    postedDate: {
      type: String,
      required: [true, 'Posted date is required.'],
      validate: {
        validator: (value: string) => isValidIsoDate(value),
        message: 'Posted date must be a valid YYYY-MM-DD calendar date.',
      },
    },
    popular: {
      type: Boolean,
      default: false,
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
  },
  {
    timestamps: true,
  }
);

equipmentSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
equipmentSchema.index({ owner: 1, createdAt: -1 });
equipmentSchema.index({ category: 1, availability: 1, createdAt: -1 });
equipmentSchema.index({ location: 1 });
equipmentSchema.index({ name: 'text', description: 'text', location: 'text' });

export const Equipment: Model<IEquipment> =
  (mongoose.models.Equipment as Model<IEquipment> | undefined) ||
  mongoose.model<IEquipment>('Equipment', equipmentSchema);
