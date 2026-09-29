import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IDomain extends Document {
  name: string;
  slug: string;
  description?: string;
  categoryId: Types.ObjectId;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DomainSchema = new Schema<IDomain>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String },
    categoryId: { type: Schema.Types.ObjectId, ref: 'DomainCategory', required: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

DomainSchema.index({ slug: 1 }, { unique: true });
DomainSchema.index({ archived: 1 });

export const Domain = (mongoose.models.Domain as Model<IDomain>) || mongoose.model<IDomain>('Domain', DomainSchema);
