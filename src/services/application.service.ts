import dbConnect from '@/lib/db/mongoose';
import { Application } from '@/models/Application';
import { ApplicationVersion } from '@/models/ApplicationVersion';
import { AuditLog } from '@/models/AuditLog';
import { requireSuperadmin, requireAuth } from '@/lib/auth/guards';
import { ApplicationField } from '@/types';
import { Types } from 'mongoose';

export class ApplicationService {
  static async createApplication(title: string, description: string, domainIds: string[], startAt: Date, endAt: Date, fields: ApplicationField[]) {
    const { user, session } = await requireAuth();
    if (session.role !== 'superadmin') throw new Error('Forbidden');
    
    await dbConnect();

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const createdBy = user.id === 'superadmin' ? new Types.ObjectId() : user._id; // Replace with proper user id mapping if superadmin has one

    const app = await Application.create({
      title,
      slug,
      description,
      domainIds,
      status: 'PUBLISHED',
      startAt,
      endAt,
      currentVersion: 1,
      createdBy: createdBy || new Types.ObjectId(),
    });

    await ApplicationVersion.create({
      applicationId: app._id,
      version: 1,
      fields,
      createdBy: createdBy || new Types.ObjectId(),
    });

    await AuditLog.create({
      action: 'APPLICATION_CREATED',
      entityType: 'APPLICATION',
      entityId: app._id,
      metadata: { title, slug, domainIds }
    });

    return app;
  }

  static async updateApplicationStatus(id: string, status: string) {
    const session = await requireSuperadmin();
    await dbConnect();
    const app = await Application.findByIdAndUpdate(id, { status }, { new: true });
    if (!app) throw new Error('Application not found');
    return app;
  }

  static async getActiveApplications() {
    await dbConnect();
    const now = new Date();
    
    await import('@/models/Domain');
    await import('@/models/DomainCategory');

    return await Application.find({
      status: 'PUBLISHED',
      startAt: { $lte: now },
      endAt: { $gte: now },
    }).populate('domainIds');
  }

  static async getApplicationWithVersion(id: string) {
    await dbConnect();
    
    await import('@/models/Domain');
    await import('@/models/DomainCategory');

    const app = await Application.findById(id).populate('domainIds');
    if (!app) throw new Error('Application not found');

    const version = await ApplicationVersion.findOne({
      applicationId: app._id,
      version: app.currentVersion
    });

    return { app, version };
  }

  static async deleteApplication(id: string) {
    const session = await requireSuperadmin();
    await dbConnect();

    const { Submission } = await import('@/models/Submission');
    const hasSubmissions = await Submission.exists({ applicationId: id });
    if (hasSubmissions) {
      throw new Error('Cannot delete application because it already has submissions. Please archive it instead.');
    }

    const app = await Application.findByIdAndDelete(id);
    if (!app) throw new Error('Application not found');

    await ApplicationVersion.deleteMany({ applicationId: id });

    await AuditLog.create({
      action: 'APPLICATION_DELETED',
      entityType: 'APPLICATION',
      entityId: app._id,
      metadata: { title: app.title }
    });

    return app;
  }
}
