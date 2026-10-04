import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { ApplicationStatus } from '@/types';

export interface IApplication extends Document {
  title: string;
  slug: string;
  description?: string;
  domainIds: Types.ObjectId[];
  status: ApplicationStatus;
  currentVersion: number;
  startAt: Date;
  endAt: Date;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  whatsappGroupLink?: string;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String },
    domainIds: [{ type: Schema.Types.ObjectId, ref: 'Domain' }],
    status: { type: String, enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], default: 'DRAFT' },
    currentVersion: { type: Number, default: 1 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    whatsappGroupLink: { type: String },
  },
  { timestamps: true }
);

ApplicationSchema.index({ status: 1, startAt: 1, endAt: 1 });
ApplicationSchema.index({ domainIds: 1, status: 1 });

export const Application =
  (mongoose.models.Application as Model<IApplication>) || mongoose.model<IApplication>('Application', ApplicationSchema);
