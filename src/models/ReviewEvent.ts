import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { ReviewStatus } from '@/types';

export interface IReviewEvent extends Document {
  submissionId: Types.ObjectId;
  applicationId: Types.ObjectId;
  reviewerId: Types.ObjectId;
  previousStatus: ReviewStatus;
  newStatus: ReviewStatus;
  domainIds?: Types.ObjectId[];
  createdAt: Date;
}

const ReviewEventSchema = new Schema<IReviewEvent>(
  {
    submissionId: { type: Schema.Types.ObjectId, ref: 'Submission', required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    previousStatus: {
      type: String,
      enum: ['PENDING', 'SHORTLISTED', 'REJECTED', 'REVIEW_LATER'],
      required: true,
    },
    newStatus: {
      type: String,
      enum: ['PENDING', 'SHORTLISTED', 'REJECTED', 'REVIEW_LATER'],
      required: true,
    },
    domainIds: [{ type: Schema.Types.ObjectId, ref: 'Domain' }],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ReviewEventSchema.index({ submissionId: 1, createdAt: -1 });
ReviewEventSchema.index({ applicationId: 1, createdAt: -1 });
ReviewEventSchema.index({ reviewerId: 1, createdAt: -1 });

export const ReviewEvent =
  (mongoose.models.ReviewEvent as Model<IReviewEvent>) || mongoose.model<IReviewEvent>('ReviewEvent', ReviewEventSchema);
