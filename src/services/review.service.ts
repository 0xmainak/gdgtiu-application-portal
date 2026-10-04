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

    return { user, submission, allowed };
  }

  static async markAttendance(submissionId: string, attendance: AttendanceStatus, targetDomainIds?: string[]) {
    const { user, submission, allowed } = await this.loadReviewable(submissionId);

    // To check if they are shortlisted, either global status is SHORTLISTED
    // or at least one of the target domains is SHORTLISTED.
    const isGlobalShortlisted = submission.status === 'SHORTLISTED';
    const hasShortlistedDomain = submission.domainReviews?.some(r => r.status === 'SHORTLISTED' && (!targetDomainIds || targetDomainIds.includes(r.domainId.toString())));
    
    if (!isGlobalShortlisted && !hasShortlistedDomain) {
      throw new Error('Attendance can only be marked for shortlisted applicants.');
    }

    const previous = submission.attendance ?? 'NOT_MARKED';
    submission.attendanceMarkedBy = user._id || user.id;
    submission.attendanceMarkedAt = new Date();
    
    // Initialize domainReviews if needed
    if (!submission.domainReviews) submission.domainReviews = [];
    const existingDomains = new Set(submission.domainReviews.map(r => r.domainId.toString()));
    for (const d of (submission.domainIds || [])) {
      if (!existingDomains.has(d.toString())) {
        submission.domainReviews.push({ domainId: d, status: submission.status, attendance: submission.attendance });
      }
    }

    const targets = targetDomainIds && targetDomainIds.length > 0
      ? targetDomainIds
      : (submission.domainIds || []).map(d => d.toString());

    for (const dId of targets) {
      const idx = submission.domainReviews.findIndex(r => r.domainId.toString() === dId);
      if (idx !== -1) {
        submission.domainReviews[idx].attendance = attendance;
      }
    }

    // Revert unchecked domains that previously had this attendance
    if (targetDomainIds && targetDomainIds.length > 0) {
      const interactableStrs = (submission.domainIds || [])
        .map(d => d.toString())
        .filter(dStr => !allowed || allowed.includes(dStr));
        
      const unchecked = interactableStrs.filter(id => !targets.includes(id));
      for (const dId of unchecked) {
        const idx = submission.domainReviews.findIndex(r => r.domainId.toString() === dId);
        if (idx !== -1 && submission.domainReviews[idx].attendance === attendance) {
          submission.domainReviews[idx].attendance = 'NOT_MARKED';
        }
      }
    }

    
    // Also update global fallback if no target specified or if all domains are marked
    if (!targetDomainIds || targetDomainIds.length === 0) {
      submission.attendance = attendance;
    }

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
    const { user, submission, allowed } = await this.loadReviewable(submissionId);

    const oldStatus = submission.status;
    const oldVersion = submission.reviewVersion;

    const domainReviews = submission.domainReviews || [];
    const existingDomains = new Set(domainReviews.map(r => r.domainId.toString()));
    for (const d of (submission.domainIds || [])) {
      if (!existingDomains.has(d.toString())) {
        domainReviews.push({ domainId: d, status: submission.status, attendance: submission.attendance });
      }
    }

    const targets = targetDomainIds && targetDomainIds.length > 0
      ? targetDomainIds
      : (submission.domainIds || []).map(d => d.toString());

    for (const dId of targets) {
      const idx = domainReviews.findIndex(r => r.domainId.toString() === dId);
      if (idx !== -1) {
        domainReviews[idx].status = newStatus;
      }
    }

    // Revert unchecked domains that previously had this status
    if (targetDomainIds && targetDomainIds.length > 0) {
      const interactableStrs = (submission.domainIds || [])
        .map(d => d.toString())
        .filter(dStr => !allowed || allowed.includes(dStr));
        
      const unchecked = interactableStrs.filter(id => !targets.includes(id));
      for (const dId of unchecked) {
        const idx = domainReviews.findIndex(r => r.domainId.toString() === dId);
        if (idx !== -1 && domainReviews[idx].status === newStatus) {
          domainReviews[idx].status = 'PENDING';
        }
      }
    }

    const setOps: any = {
      domainReviews,
      reviewedBy: user._id || user.id,
      reviewedAt: new Date(),
    };

    if (!targetDomainIds || targetDomainIds.length === 0) {
      setOps.status = newStatus;
    }

    const updated = await Submission.findOneAndUpdate(
      { _id: submissionId, reviewVersion: oldVersion },
      { 
        $set: setOps,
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
