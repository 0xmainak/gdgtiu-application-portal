import dbConnect from '@/lib/db/mongoose';
import { Application } from '@/models/Application';
import { ApplicationVersion } from '@/models/ApplicationVersion';
import { AuditLog } from '@/models/AuditLog';
import { requireAdmin, requireAuth } from '@/lib/auth/guards';
import { ApplicationField } from '@/types';
import { Types } from 'mongoose';

export class ApplicationService {
  static async createApplication(title: string, description: string, domainIds: string[], startAt: Date, endAt: Date, fields: ApplicationField[], whatsappGroupLink?: string) {
    const { user } = await requireAdmin();
    
    await dbConnect();

    if (!title?.trim()) throw new Error('Title is required');
    if (!(startAt < endAt)) throw new Error('The closing time must be after the opening time');
    if (!Array.isArray(fields) || fields.length === 0) throw new Error('Add at least one field');
    const FIELD_TYPES = ['STRING', 'LONG_TEXT', 'INTEGER', 'PHONE', 'EMAIL', 'URL', 'SELECT'];
    for (const f of fields) {
      if (!f.id || !f.label?.trim()) throw new Error('Every field needs a label');
      if (!FIELD_TYPES.includes(f.type)) throw new Error(`Unknown field type for "${f.label}"`);
      if (f.type === 'SELECT' && (!Array.isArray(f.options) || f.options.filter(Boolean).length < 2)) {
        throw new Error(`"${f.label}" needs at least two dropdown options`);
      }
    }

    // Slugs are unique; add a suffix when the title has been used before
    const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    let slug = baseSlug;
    for (let n = 2; await Application.exists({ slug }); n++) slug = `${baseSlug}-${n}`;
    const createdBy = user.id === 'superadmin' ? new Types.ObjectId() : user._id; // Replace with proper user id mapping if superadmin has one

    const app = await Application.create({
      title,
      slug,
      description,
      domainIds,
      status: 'PUBLISHED',
      startAt,
      endAt,
      whatsappGroupLink,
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
      actorId: createdBy,
      metadata: { title, slug, domainIds }
    });

    return app;
  }

  static async updateApplication(id: string, title: string, description: string, domainIds: string[], startAt: Date, endAt: Date, fields: ApplicationField[], whatsappGroupLink?: string) {
    const { user } = await requireAdmin();
    
    await dbConnect();

    if (!title?.trim()) throw new Error('Title is required');
    if (!(startAt < endAt)) throw new Error('The closing time must be after the opening time');
    if (!Array.isArray(fields) || fields.length === 0) throw new Error('Add at least one field');
    const FIELD_TYPES = ['STRING', 'LONG_TEXT', 'INTEGER', 'PHONE', 'EMAIL', 'URL', 'SELECT'];
    for (const f of fields) {
      if (!f.id || !f.label?.trim()) throw new Error('Every field needs a label');
      if (!FIELD_TYPES.includes(f.type)) throw new Error(`Unknown field type for "${f.label}"`);
      if (f.type === 'SELECT' && (!Array.isArray(f.options) || f.options.filter(Boolean).length < 2)) {
        throw new Error(`"${f.label}" needs at least two dropdown options`);
      }
    }

    const app = await Application.findById(id);
    if (!app) throw new Error('Application not found');

    const createdBy = user.id === 'superadmin' ? new Types.ObjectId() : user._id;

    const nextVersion = app.currentVersion + 1;
    
    await ApplicationVersion.create({
      applicationId: app._id,
      version: nextVersion,
      fields,
      createdBy: createdBy || new Types.ObjectId(),
    });

    app.title = title;
    app.description = description;
    app.domainIds = domainIds as unknown as Types.ObjectId[];
    app.startAt = startAt;
    app.endAt = endAt;
    if (whatsappGroupLink !== undefined) {
      app.whatsappGroupLink = whatsappGroupLink;
    }
    app.currentVersion = nextVersion;

    await app.save();

    await AuditLog.create({
      action: 'APPLICATION_UPDATED',
      entityType: 'APPLICATION',
      entityId: app._id,
      actorId: createdBy,
      metadata: { title, version: nextVersion, domainIds }
    });

    return app;
  }

  static async updateApplicationStatus(id: string, status: string) {
    const { user } = await requireAdmin();
    await dbConnect();
    const app = await Application.findByIdAndUpdate(id, { status }, { new: true });
    if (!app) throw new Error('Application not found');
    
    await AuditLog.create({
      action: 'APPLICATION_STATUS_UPDATED',
      entityType: 'APPLICATION',
      entityId: app._id,
      actorId: user._id || user.id,
      metadata: { status }
    });
    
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
    const { user } = await requireAdmin();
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
      actorId: user._id || user.id,
      metadata: { title: app.title }
    });

    return app;
  }
}
