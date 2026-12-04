import mongoose, { type HydratedDocument, type Model, Schema, type Types } from 'mongoose';

export interface ISavedEquipment {
  seedKey?: string;
  user: Types.ObjectId;
  equipment: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type SavedEquipmentDocument = HydratedDocument<ISavedEquipment>;

const savedEquipmentSchema = new Schema<ISavedEquipment>(
  {
    seedKey: {
      type: String,
      trim: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
    },
    equipment: {
      type: Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Equipment reference is required.'],
    },
  },
  {
    timestamps: true,
  }
);

savedEquipmentSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
savedEquipmentSchema.index({ user: 1, equipment: 1 }, { unique: true });
savedEquipmentSchema.index({ user: 1, createdAt: -1 });

export const SavedEquipment: Model<ISavedEquipment> =
  (mongoose.models.SavedEquipment as Model<ISavedEquipment> | undefined) ||
  mongoose.model<ISavedEquipment>('SavedEquipment', savedEquipmentSchema);
