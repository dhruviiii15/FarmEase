import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';

export type NotificationType = 'rental' | 'task' | 'system';

export const NOTIFICATION_TYPES: readonly NotificationType[] = [
  'rental',
  'task',
  'system',
] as const;

export type NotificationRelatedModel =
  | 'RentalRequest'
  | 'FarmingTask'
  | 'Equipment';

export const NOTIFICATION_RELATED_MODELS: readonly NotificationRelatedModel[] = [
  'RentalRequest',
  'FarmingTask',
  'Equipment',
] as const;

export interface INotification {
  seedKey?: string;
  user: Types.ObjectId;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  relatedModel: NotificationRelatedModel | null;
  relatedId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationDocument = HydratedDocument<INotification>;

const notificationSchema = new Schema<INotification>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Notification recipient is required.'],
    },
    title: {
      type: String,
      required: [true, 'Notification title is required.'],
      trim: true,
      minlength: [1, 'Notification title cannot be empty.'],
      maxlength: [160, 'Notification title cannot exceed 160 characters.'],
    },
    body: {
      type: String,
      required: [true, 'Notification body is required.'],
      trim: true,
      minlength: [1, 'Notification body cannot be empty.'],
      maxlength: [1000, 'Notification body cannot exceed 1000 characters.'],
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: NOTIFICATION_TYPES,
        message: 'Invalid notification type.',
      },
      default: 'system',
    },
    read: {
      type: Boolean,
      default: false,
    },
    relatedModel: {
      type: String,
      enum: {
        values: NOTIFICATION_RELATED_MODELS,
        message: 'Invalid related model reference.',
      },
      default: null,
    },
    relatedId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification> | undefined) ||
  mongoose.model<INotification>('Notification', notificationSchema);
