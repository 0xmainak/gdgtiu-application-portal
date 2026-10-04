import dbConnect from '@/lib/db/mongoose';
import { DomainCategory } from '@/models/DomainCategory';
import { AuditLog } from '@/models/AuditLog';
import { requireAdmin } from '@/lib/auth/guards';

export class DomainCategoryService {
  static async createCategory(name: string) {
    const { user } = await requireAdmin();
    await dbConnect();

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const category = await DomainCategory.create({ name, slug });
    
    await AuditLog.create({
      action: 'DOMAIN_CATEGORY_CREATED',
      entityType: 'DOMAIN_CATEGORY',
      entityId: category._id,
      metadata: { name, slug }
    });
    
    return category;
  }

  static async getCategories() {
    await requireAdmin();
    await dbConnect();
    return await DomainCategory.find().sort({ name: 1 });
  }

  static async deleteCategory(id: string) {
    const { user } = await requireAdmin();
    await dbConnect();

    // Check if category is in use
    const { Domain } = await import('@/models/Domain');
    const inUse = await Domain.exists({ categoryId: id });
    if (inUse) {
      throw new Error('Cannot delete category because it is assigned to one or more domains.');
    }

    const category = await DomainCategory.findByIdAndDelete(id);
    if (!category) throw new Error('Category not found');

    await AuditLog.create({
      action: 'DOMAIN_CATEGORY_DELETED',
      entityType: 'DOMAIN_CATEGORY',
      entityId: category._id,
      metadata: { name: category.name }
    });

    return category;
  }
}
