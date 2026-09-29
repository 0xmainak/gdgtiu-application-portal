import dbConnect from '@/lib/db/mongoose';
import { Application } from '@/models/Application';
import { ApplicationVersion } from '@/models/ApplicationVersion';
import { Submission } from '@/models/Submission';
import { AuditLog } from '@/models/AuditLog';
import { requireOnboarding } from '@/lib/auth/guards';
import { ApplicationField } from '@/types';

export class SubmissionService {
  static async submitApplication(applicationId: string, answers: Record<string, unknown>) {
    const { user } = await requireOnboarding();
    await dbConnect();

    const now = new Date();
    const app = await Application.findById(applicationId);
    if (!app || app.status !== 'PUBLISHED' || app.startAt > now || app.endAt < now) {
      throw new Error('APPLICATION_CLOSED');
    }

    const version = await ApplicationVersion.findOne({
      applicationId: app._id,
      version: app.currentVersion
    });

    if (!version) throw new Error('APPLICATION_VERSION_NOT_FOUND');

    // Validation
    const validatedAnswers: Record<string, unknown> = {};
    for (const field of version.fields as ApplicationField[]) {
      const val = answers[field.id];
      if (field.required && (val === undefined || val === null || val === '')) {
        throw new Error(`Field ${field.label} is required`);
      }
      
      if (val !== undefined && val !== null && val !== '') {
        if (field.type === 'INTEGER' && !Number.isInteger(Number(val))) {
           throw new Error(`Field ${field.label} must be an integer`);
        }
      }
      validatedAnswers[field.id] = val;
    }

    try {
      const submission = await Submission.create({
        applicationId: app._id,
        applicationVersion: app.currentVersion,
        applicantId: user._id || user.id,
        applicantSnapshot: {
          name: user.name,
          email: user.email,
          passoutYear: user.passoutYear,
        },
        fieldSnapshot: version.fields,
        answers: validatedAnswers,
      });

      await AuditLog.create({
        action: 'APPLICATION_SUBMITTED',
        entityType: 'SUBMISSION',
        entityId: submission._id,
        actorId: user._id || user.id,
        metadata: { applicationId: app._id }
      });

      return submission;
    } catch (e: any) {
      if (e.code === 11000) {
        throw new Error('ALREADY_SUBMITTED');
      }
      throw e;
    }
  }

  static async getMySubmissions() {
    const { user } = await requireOnboarding();
    await dbConnect();

    return await Submission.find({ applicantId: user._id || user.id }).populate('applicationId');
  }
}
