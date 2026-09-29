import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IDomain extends Document {
  name: string;
  slug: string;
  description?: string;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DomainSchema = new Schema<IDomain>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

DomainSchema.index({ slug: 1 }, { unique: true });
DomainSchema.index({ archived: 1 });

export const Domain = (mongoose.models.Domain as Model<IDomain>) || mongoose.model<IDomain>('Domain', DomainSchema);
