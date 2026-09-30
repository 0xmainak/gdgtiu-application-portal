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

  /**
   * Public, read-only catalogue for the student site: categories with their domains, and for
   * each domain the currently open applications recruiting for it.
   * An open application with no domains selected recruits for every domain.
   */
  static async getPublicCatalog() {
    await dbConnect();
    const { DomainCategory } = await import('@/models/DomainCategory');
    const { Application } = await import('@/models/Application');

    const now = new Date();
    const [categories, domains, openApps] = await Promise.all([
      DomainCategory.find().select('name slug').lean(),
      Domain.find({ archived: { $ne: true } }).select('name slug description categoryId').sort({ name: 1 }).lean(),
      Application.find({ status: 'PUBLISHED', startAt: { $lte: now }, endAt: { $gte: now } })
        .select('title endAt domainIds')
        .lean(),
    ]);

    const openFor = (domainId: string) =>
      openApps
        .filter((a) => a.domainIds.length === 0 || a.domainIds.some((id) => id.toString() === domainId))
        .map((a) => ({ _id: a._id.toString(), title: a.title, endAt: a.endAt }));

    return categories
      .map((c) => ({
        _id: c._id.toString(),
        name: c.name,
        slug: c.slug,
        domains: domains
          .filter((d) => d.categoryId?.toString() === c._id.toString())
          .map((d) => ({
            _id: d._id.toString(),
            name: d.name,
            slug: d.slug,
            description: d.description,
            openApplications: openFor(d._id.toString()),
          })),
      }))
      .filter((c) => c.domains.length > 0)
      .sort((a, b) => b.domains.length - a.domains.length);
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

    // "All teams" applications don't list domains, so also protect domains applicants have picked
    const { Submission } = await import('@/models/Submission');
    if (await Submission.exists({ domainIds: id })) {
      throw new Error('Cannot delete this domain because applicants have already chosen it. Archive it instead.');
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
