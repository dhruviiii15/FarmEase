import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';

export type TaskApplicationStatus =
  | 'applied'
  | 'withdrawn'
  | 'accepted'
  | 'rejected';

export const TASK_APPLICATION_STATUSES: readonly TaskApplicationStatus[] = [
  'applied',
  'withdrawn',
  'accepted',
  'rejected',
] as const;

export interface ITaskApplication {
  seedKey?: string;
  task: Types.ObjectId;
  applicant: Types.ObjectId;
  message: string;
  status: TaskApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type TaskApplicationDocument = HydratedDocument<ITaskApplication>;

const taskApplicationSchema = new Schema<ITaskApplication>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'FarmingTask',
      required: [true, 'Task reference is required.'],
    },
    applicant: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Applicant reference is required.'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Application message cannot exceed 1000 characters.'],
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: TASK_APPLICATION_STATUSES,
        message: 'Invalid task application status.',
      },
      default: 'applied',
    },
  },
  {
    timestamps: true,
  }
);

taskApplicationSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
taskApplicationSchema.index({ task: 1, applicant: 1 }, { unique: true });
taskApplicationSchema.index({ applicant: 1, createdAt: -1 });

export const TaskApplication: Model<ITaskApplication> =
  (mongoose.models.TaskApplication as Model<ITaskApplication> | undefined) ||
  mongoose.model<ITaskApplication>('TaskApplication', taskApplicationSchema);
