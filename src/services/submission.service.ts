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
    
    // Fetch domains the user is applying for to get their categories
    // Assuming answers contains 'selectedDomains' or we pass it explicitly. Let's pass it explicitly.
    // For now, if the app has multiple domains, the user should provide selectedDomainIds.
    const selectedDomainIds = Array.isArray(answers.selectedDomainIds) ? answers.selectedDomainIds as string[] : [];

    // Applicants may only pick from the domains this application is recruiting for
    // (an application with no domains selected is open to every non-archived domain)
    const { Domain } = await import('@/models/Domain');
    const allowedDomainIds = app.domainIds.length > 0
      ? app.domainIds.map(id => id.toString())
      : (await Domain.find({ archived: { $ne: true } }).select('_id')).map(d => d._id.toString());
    if (selectedDomainIds.length === 0) {
      throw new Error('Please select at least one domain.');
    }
    if (selectedDomainIds.some(id => !allowedDomainIds.includes(String(id)))) {
      throw new Error('One or more selected domains are not part of this application.');
    }

    let selectedCategoryIds: string[] = [];
    if (selectedDomainIds.length > 0) {
      const domains = await Domain.find({ _id: { $in: selectedDomainIds } });
      selectedCategoryIds = domains.map(d => d.categoryId?.toString()).filter(Boolean);
    }

    for (const field of version.fields as ApplicationField[]) {
      const val = answers[field.id];
      
      let isRequired = field.required; // default backward compatibility
      if (field.requiredType === 'ALL') {
        isRequired = true;
      } else if (field.requiredType === 'CATEGORY') {
        if (field.requiredCategoryIds && field.requiredCategoryIds.length > 0) {
          const overlap = field.requiredCategoryIds.some(catId => selectedCategoryIds.includes(catId.toString()));
          isRequired = overlap;
        } else {
          isRequired = false;
        }
      } else if (field.requiredType === 'OPTIONAL') {
        isRequired = false;
      }

      if (isRequired && (val === undefined || val === null || val === '')) {
        throw new Error(`Field ${field.label} is required based on your selected domains.`);
      }
      
      if (val !== undefined && val !== null && val !== '') {
        if (field.type === 'INTEGER' && !Number.isInteger(Number(val))) {
           throw new Error(`Field ${field.label} must be an integer`);
        }
      }
      validatedAnswers[field.id] = val;
    }

    // Don't rely solely on the unique index: it may not have been built on the collection
    const existing = await Submission.exists({ applicationId: app._id, applicantId: user._id || user.id });
    if (existing) throw new Error('ALREADY_SUBMITTED');

    try {
      const submission = await Submission.create({
        applicationId: app._id,
        applicationVersion: app.currentVersion,
        applicantId: user._id || user.id,
        domainIds: selectedDomainIds,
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
        metadata: { applicationId: app._id, domainIds: selectedDomainIds }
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

    await import('@/models/Domain');
    return await Submission.find({ applicantId: user._id || user.id })
      .select('-fieldSnapshot -answers')
      .populate('applicationId', 'title endAt')
      .populate('domainIds', 'name')
      .sort({ submittedAt: -1 });
  }
}
