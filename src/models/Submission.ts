import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { ApplicationField, AttendanceStatus, ReviewStatus } from '@/types';

export interface ISubmission extends Document {
  applicationId: Types.ObjectId;
  applicationVersion: number;
  applicantId: Types.ObjectId;
  domainIds?: Types.ObjectId[];
  applicantSnapshot: {
    name: string;
    email: string;
    passoutYear: number;
  };
  fieldSnapshot: ApplicationField[];
  answers: Record<string, unknown>;
  status: ReviewStatus;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  reviewVersion: number;
  attendance: AttendanceStatus;
  attendanceMarkedBy?: Types.ObjectId;
  attendanceMarkedAt?: Date;
  domainReviews?: {
    domainId: Types.ObjectId;
    status: ReviewStatus;
    attendance: AttendanceStatus;
  }[];
  submittedAt: Date;
  updatedAt: Date;
}

const SubmissionSchema = new Schema<ISubmission>(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true },
    applicationVersion: { type: Number, required: true },
    applicantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    domainIds: [{ type: Schema.Types.ObjectId, ref: 'Domain' }],
    applicantSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      passoutYear: { type: Number, required: true },
    },
    fieldSnapshot: { type: Schema.Types.Mixed, required: true },
    answers: { type: Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'SHORTLISTED', 'REJECTED', 'REVIEW_LATER'],
      default: 'PENDING',
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewVersion: { type: Number, default: 0 },
    attendance: { type: String, enum: ['NOT_MARKED', 'ATTENDED', 'NO_SHOW'], default: 'NOT_MARKED' },
    attendanceMarkedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    attendanceMarkedAt: { type: Date },
    domainReviews: [
      {
        domainId: { type: Schema.Types.ObjectId, ref: 'Domain', required: true },
        status: {
          type: String,
          enum: ['PENDING', 'SHORTLISTED', 'REJECTED', 'REVIEW_LATER'],
          default: 'PENDING',
        },
        attendance: {
          type: String,
          enum: ['NOT_MARKED', 'ATTENDED', 'NO_SHOW'],
          default: 'NOT_MARKED',
        },
      },
    ],
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

SubmissionSchema.index({ applicationId: 1, applicantId: 1 }, { unique: true });
SubmissionSchema.index({ applicationId: 1, status: 1 });
SubmissionSchema.index({ applicationId: 1, submittedAt: 1 });
SubmissionSchema.index({ applicantId: 1, submittedAt: -1 });

export const Submission =
  (mongoose.models.Submission as Model<ISubmission>) || mongoose.model<ISubmission>('Submission', SubmissionSchema);
