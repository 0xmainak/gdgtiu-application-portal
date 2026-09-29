import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { ApplicationField } from '@/types';

export interface IApplicationVersion extends Document {
  applicationId: Types.ObjectId;
  version: number;
  fields: ApplicationField[];
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const ApplicationVersionSchema = new Schema<IApplicationVersion>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true },
    version: { type: Number, required: true },
    fields: { type: Schema.Types.Mixed, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ApplicationVersionSchema.index({ applicationId: 1, version: 1 }, { unique: true });

export const ApplicationVersion =
  (mongoose.models.ApplicationVersion as Model<IApplicationVersion>) ||
  mongoose.model<IApplicationVersion>('ApplicationVersion', ApplicationVersionSchema);
