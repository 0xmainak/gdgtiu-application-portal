import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IDomainMembership extends Document {
  userId: Types.ObjectId;
  domainId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DomainMembershipSchema = new Schema<IDomainMembership>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    domainId: { type: Schema.Types.ObjectId, ref: 'Domain', required: true },
  },
  { timestamps: true }
);

DomainMembershipSchema.index({ userId: 1, domainId: 1 }, { unique: true });
DomainMembershipSchema.index({ domainId: 1 });

export const DomainMembership =
  (mongoose.models.DomainMembership as Model<IDomainMembership>) ||
  mongoose.model<IDomainMembership>('DomainMembership', DomainMembershipSchema);
