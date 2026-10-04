import dbConnect from '@/lib/db/mongoose';
import { Types } from 'mongoose';
import { Submission } from '@/models/Submission';
import { ReviewEvent } from '@/models/ReviewEvent';
import { AuditLog } from '@/models/AuditLog';
import { requireAuth } from '@/lib/auth/guards';
import * as permissions from '@/lib/auth/permissions';
import { AttendanceStatus, ReviewStatus } from '@/types';

export class ReviewService {
  /** Loads a submission the current user is allowed to review (team members: only their teams' applicants). */
  private static async loadReviewable(submissionId: string) {
    const { user, session } = await requireAuth();
    await dbConnect();

    const submission = await Submission.findById(submissionId);
    if (!submission) throw new Error('Submission not found');

    await permissions.requireApplicationAccess(user, session, submission.applicationId);

    const allowed = await permissions.getReviewableDomainIds(user, session);
    if (allowed && !(submission.domainIds ?? []).some((d) => allowed.includes(d.toString()))) {
      throw new Error('Forbidden: Unauthorized Domain');
    }

    return { user, submission };
  }

  static async markAttendance(submissionId: string, attendance: AttendanceStatus, targetDomainIds?: string[]) {
    const { user, submission } = await this.loadReviewable(submissionId);

    if (submission.status !== 'SHORTLISTED') {
      throw new Error('Attendance can only be marked for shortlisted applicants.');
    }

    const previous = submission.attendance ?? 'NOT_MARKED';
    submission.attendance = attendance;
    submission.attendanceMarkedBy = user._id || user.id;
    submission.attendanceMarkedAt = new Date();
    await submission.save();

    await AuditLog.create({
      action: 'ATTENDANCE_MARKED',
      entityType: 'SUBMISSION',
      entityId: submission._id,
      actorId: user._id || user.id,
      metadata: { previous, attendance, domainIds: targetDomainIds },
    });

    return submission;
  }

  static async reviewSubmission(submissionId: string, newStatus: ReviewStatus, targetDomainIds?: string[]) {
    const { user, submission } = await this.loadReviewable(submissionId);

    const oldStatus = submission.status;
    const oldVersion = submission.reviewVersion;

    const updated = await Submission.findOneAndUpdate(
      { _id: submissionId, reviewVersion: oldVersion },
      { 
        $set: { 
          status: newStatus,
          reviewedBy: user._id || user.id,
          reviewedAt: new Date(),
        },
        $inc: { reviewVersion: 1 }
      },
      { new: true }
    );

    if (!updated) {
      throw new Error('REVIEW_CONFLICT');
    }

    await ReviewEvent.create({
      submissionId: submission._id,
      applicationId: submission.applicationId,
      reviewerId: user._id || user.id,
      previousStatus: oldStatus,
      newStatus,
      domainIds: targetDomainIds as unknown as Types.ObjectId[],
    });

    await AuditLog.create({
      action: 'REVIEW_STATUS_CHANGED',
      entityType: 'SUBMISSION',
      entityId: submission._id,
      actorId: user._id || user.id,
      metadata: { previousStatus: oldStatus, newStatus, domainIds: targetDomainIds }
    });

    return updated;
  }
}
