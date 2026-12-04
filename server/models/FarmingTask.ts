import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';
import { isValidIsoDate } from '../utils/dates.ts';

export type TaskCategory =
  | 'Planting'
  | 'Harvesting'
  | 'Weeding'
  | 'Irrigation'
  | 'General Labor'
  | 'Livestock';

export const TASK_CATEGORIES: readonly TaskCategory[] = [
  'Planting',
  'Harvesting',
  'Weeding',
  'Irrigation',
  'General Labor',
  'Livestock',
] as const;

export type TaskStatus = 'open' | 'filled' | 'closed';

export const TASK_STATUSES: readonly TaskStatus[] = [
  'open',
  'filled',
  'closed',
] as const;

export interface IFarmingTask {
  seedKey?: string;
  title: string;
  description: string;
  category: TaskCategory;
  location: string;
  wage: number;
  workDate: string;
  postedDate: string;
  duration: string;
  workersNeeded: number;
  contactName: string;
  contactPhone: string;
  owner: Types.ObjectId;
  status: TaskStatus;
  applicantsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type FarmingTaskDocument = HydratedDocument<IFarmingTask>;

const farmingTaskSchema = new Schema<IFarmingTask>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required.'],
      trim: true,
      minlength: [3, 'Task title must be at least 3 characters.'],
      maxlength: [140, 'Task title cannot exceed 140 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Task description is required.'],
      trim: true,
      minlength: [10, 'Task description must be at least 10 characters.'],
      maxlength: [3000, 'Task description cannot exceed 3000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Task category is required.'],
      enum: {
        values: TASK_CATEGORIES,
        message: 'Invalid task category.',
      },
    },
    location: {
      type: String,
      required: [true, 'Task location is required.'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters.'],
      maxlength: [120, 'Location cannot exceed 120 characters.'],
    },
    wage: {
      type: Number,
      required: [true, 'Wage/budget is required.'],
      min: [1, 'Wage must be at least 1.'],
      max: [100000, 'Wage cannot exceed 100,000.'],
    },
    workDate: {
      type: String,
      required: [true, 'Work date is required.'],
      validate: {
        validator: (value: string) => isValidIsoDate(value),
        message: 'Work date must be a valid YYYY-MM-DD calendar date.',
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
    duration: {
      type: String,
      required: [true, 'Duration is required.'],
      trim: true,
      minlength: [1, 'Duration is required.'],
      maxlength: [60, 'Duration cannot exceed 60 characters.'],
    },
    workersNeeded: {
      type: Number,
      required: [true, 'Number of workers is required.'],
      min: [1, 'At least 1 worker is required.'],
      max: [500, 'Workers needed cannot exceed 500.'],
      validate: {
        validator: Number.isInteger,
        message: 'Workers needed must be a whole number.',
      },
    },
    contactName: {
      type: String,
      required: [true, 'Contact name is required.'],
      trim: true,
      minlength: [2, 'Contact name must be at least 2 characters.'],
      maxlength: [100, 'Contact name cannot exceed 100 characters.'],
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required.'],
      trim: true,
      minlength: [5, 'Contact phone must be at least 5 characters.'],
      maxlength: [30, 'Contact phone cannot exceed 30 characters.'],
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task owner is required.'],
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: TASK_STATUSES,
        message: 'Invalid task status.',
      },
      default: 'open',
    },
    applicantsCount: {
      type: Number,
      default: 0,
      min: [0, 'Applicants count cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Applicants count must be a whole number.',
      },
    },
  },
  {
    timestamps: true,
  }
);

farmingTaskSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
farmingTaskSchema.index({ owner: 1, createdAt: -1 });
farmingTaskSchema.index({ status: 1, category: 1, createdAt: -1 });
farmingTaskSchema.index({ location: 1 });
farmingTaskSchema.index({ title: 'text', description: 'text', location: 'text' });

export const FarmingTask: Model<IFarmingTask> =
  (mongoose.models.FarmingTask as Model<IFarmingTask> | undefined) ||
  mongoose.model<IFarmingTask>('FarmingTask', farmingTaskSchema);
