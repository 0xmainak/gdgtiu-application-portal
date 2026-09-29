import dbConnect from '@/lib/db/mongoose';
import { Domain } from '@/models/Domain';
import { DomainMembership } from '@/models/DomainMembership';
import { User } from '@/models/User';
import { AuditLog } from '@/models/AuditLog';
import { requireSuperadmin } from '@/lib/auth/guards';

export class DomainService {
  static async createDomain(name: string, categoryId: string, description?: string) {
    const session = await requireSuperadmin();
    await dbConnect();

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const domain = await Domain.create({ name, slug, description, categoryId });
    
    await AuditLog.create({
      action: 'DOMAIN_CREATED',
      entityType: 'DOMAIN',
      entityId: domain._id,
      metadata: { name, slug, categoryId }
    });
    
    return domain;
  }

  static async getDomains() {
    await requireSuperadmin();
    await dbConnect();
    
    return await Domain.find().sort({ name: 1 });
  }

  static async addMember(domainId: string, email: string, isLead: boolean = false, isReportAdmin: boolean = false) {
    await requireSuperadmin();
    await dbConnect();

    const emailNormalized = email.toLowerCase().trim();
    let user = await User.findOne({ emailNormalized });
    
    if (!user) {
      user = await User.create({
        email,
        emailNormalized,
        onboardingCompleted: false,
        reportAdmin: isReportAdmin
      });
    } else if (isReportAdmin && !user.reportAdmin) {
      user.reportAdmin = true;
      await user.save();
    }

    const membership = await DomainMembership.findOneAndUpdate(
      { userId: user._id || user.id, domainId },
      { isLead },
      { upsert: true, new: true }
    );

    await AuditLog.create({
      action: 'DOMAIN_MEMBER_ADDED',
      entityType: 'DOMAIN_MEMBERSHIP',
      entityId: membership._id,
      metadata: { userId: user._id, domainId, isLead }
    });

    return membership;
  }

  static async getDomain(id: string) {
    await requireSuperadmin();
    await dbConnect();
    return await Domain.findById(id);
  }

  static async updateDomain(id: string, updates: { name?: string; description?: string }) {
    await requireSuperadmin();
    await dbConnect();

    const data: any = { ...updates };
    if (updates.name) {
      data.slug = updates.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }

    const domain = await Domain.findByIdAndUpdate(id, data, { new: true });
    return domain;
  }

  static async getMembers(domainId: string) {
    await requireSuperadmin();
    await dbConnect();
    
    return await DomainMembership.find({ domainId }).populate('userId');
  }

  static async removeMember(domainId: string, userId: string) {
    await requireSuperadmin();
    await dbConnect();

    await DomainMembership.findOneAndDelete({ domainId, userId });
    return { success: true };
  }

  static async deleteDomain(id: string) {
    const session = await requireSuperadmin();
    await dbConnect();

    const { Application } = await import('@/models/Application');
    const inUse = await Application.exists({ domainIds: id });
    if (inUse) {
      throw new Error('Cannot delete domain because it is used in one or more applications.');
    }

    const domain = await Domain.findByIdAndDelete(id);
    if (!domain) throw new Error('Domain not found');

    await DomainMembership.deleteMany({ domainId: id });

    await AuditLog.create({
      action: 'DOMAIN_DELETED',
      entityType: 'DOMAIN',
      entityId: domain._id,
      metadata: { name: domain.name }
    });

    return domain;
  }
}
