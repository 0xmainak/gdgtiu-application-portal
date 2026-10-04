import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  email: string;
  emailNormalized: string;
  id?: string;
  name?: string;
  passoutYear?: number;
  onboardingCompleted: boolean;
  reportAdmin: boolean;
  isAdmin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true },
    emailNormalized: { type: String, required: true, unique: true },
    name: { type: String },
    passoutYear: { type: Number },
    onboardingCompleted: { type: Boolean, default: false },
    reportAdmin: { type: Boolean, default: false },
    isAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User = (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', UserSchema);
