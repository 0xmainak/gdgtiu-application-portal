import dbConnect from '@/lib/db/mongoose';
import { DomainMembership } from '@/models/DomainMembership';
import { Application } from '@/models/Application';
import { IUser } from '@/models/User';
import { Types } from 'mongoose';

export async function requireDomainAccess(user: IUser, session: any, domainId: string | Types.ObjectId): Promise<boolean> {
  if (session.role === 'superadmin') return true;
  if (user.reportAdmin) return true;

  await dbConnect();
  const membership = await DomainMembership.findOne({
    userId: user._id || user.id,
    domainId,
  });

  if (!membership) {
    throw new Error('Forbidden: Unauthorized Domain');
  }

  return true;
}

export async function requireApplicationAccess(user: IUser, session: any, applicationId: string | Types.ObjectId): Promise<boolean> {
  if (session.role === 'superadmin') return true;
  if (user.reportAdmin) return true;

  await dbConnect();
  const app = await Application.findById(applicationId).select('domainIds');
  if (!app) {
    throw new Error('Application Not Found');
  }

  // An application with no domains selected recruits for every domain, so any team member may review it
  if (app.domainIds.length === 0) {
    const memberships = await DomainMembership.countDocuments({ userId: user._id || user.id });
    if (memberships === 0) throw new Error('Forbidden: Unauthorized Domain');
    return true;
  }

  const hasAccess = await Promise.all(
    app.domainIds.map((domainId: Types.ObjectId) => 
      requireDomainAccess(user, session, domainId).catch(() => false)
    )
  );

  if (!hasAccess.some(access => access)) {
    throw new Error('Forbidden: Unauthorized Domain');
  }

  return true;
}

/**
 * Domains whose applicants this user may see and review.
 * `null` means every domain (superadmin / report admin); team members only get their own domains.
 */
export async function getReviewableDomainIds(user: IUser, session: any): Promise<string[] | null> {
  if (session.role === 'superadmin' || user.reportAdmin) return null;
  await dbConnect();
  const memberships = await DomainMembership.find({ userId: user._id || user.id }).select('domainId');
  return memberships.map((m) => m.domainId.toString());
}

export async function requireReviewer(user: IUser, session: any): Promise<boolean> {
  if (session.role === 'superadmin') return true;
  if (user.reportAdmin) return true;

  await dbConnect();
  const memberships = await DomainMembership.find({ userId: user._id || user.id });
  if (memberships.length === 0) {
    throw new Error('Forbidden: Requires Reviewer Access');
  }
  return true;
}
