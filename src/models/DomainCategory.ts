import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IDomainCategory extends Document {
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const DomainCategorySchema = new Schema<IDomainCategory>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export const DomainCategory =
  (mongoose.models.DomainCategory as Model<IDomainCategory>) || mongoose.model<IDomainCategory>('DomainCategory', DomainCategorySchema);
