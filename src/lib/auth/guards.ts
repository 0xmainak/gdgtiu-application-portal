import { getSession } from './session';
import dbConnect from '@/lib/db/mongoose';
import { User, IUser } from '@/models/User';
import { redirect } from 'next/navigation';

export async function requireAuth(): Promise<{ user: IUser; session: any }> {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  if (session.role === 'superadmin') {
    // Superadmin bypasses normal user lookups for non-DB strict operations
    // If a route needs a DB user, superadmin handles it differently or has a mock.
    // However, returning a mock or handling it per-route is better.
    return { 
      user: { 
        id: '000000000000000000000000',
        _id: '000000000000000000000000',
        email: session.email, 
        name: 'Super Admin',
        passoutYear: new Date().getFullYear(),
        role: 'superadmin',
        reportAdmin: true,
        onboardingCompleted: true
      } as unknown as IUser, 
      session 
    };
  }

  await dbConnect();
  const user = await User.findById(session.userId);
  if (!user) {
    redirect('/login');
  }

  return { user, session };
}

export async function requireOnboarding(): Promise<{ user: IUser; session: any }> {
  const auth = await requireAuth();
  if (auth.session.role !== 'superadmin' && !auth.user.onboardingCompleted) {
    redirect('/onboarding');
  }
  return auth;
}

export async function requireSuperadmin() {
  const session = await getSession();
  if (!session || session.role !== 'superadmin') {
    redirect('/login');
  }
  return session;
}

export async function requireAdmin() {
  const { user, session } = await requireAuth();
  if (session.role === 'superadmin' || user.isAdmin) {
    return { user, session };
  }
  throw new Error('Forbidden: Requires Admin');
}

export async function requireReportAdmin() {
  const { user, session } = await requireAuth();
  if (session.role === 'superadmin' || user.isAdmin || user.reportAdmin) {
    return { user, session };
  }
  throw new Error('Forbidden: Requires Report Admin');
}

export async function requireReportAccess() {
  const { user, session } = await requireAuth();
  if (session.role === 'superadmin' || user.isAdmin || user.reportAdmin) {
    return { user, session, fullAccess: true };
  }
  
  const { DomainMembership } = await import('@/models/DomainMembership');
  const membershipCount = await DomainMembership.countDocuments({ userId: user._id || user.id });
  
  if (membershipCount > 0) {
    return { user, session, fullAccess: false };
  }

  throw new Error('Forbidden: Requires Report Access');
}

export async function requireAdminPanelAccess() {
  const { user, session } = await requireOnboarding();
  if (session.role === 'superadmin' || user.isAdmin || user.reportAdmin) {
    return { user, session };
  }

  // Check if user is a domain member/lead anywhere
  const { DomainMembership } = await import('@/models/DomainMembership');
  const membershipCount = await DomainMembership.countDocuments({ userId: user._id });
  
  if (membershipCount > 0) {
    return { user, session };
  }

  redirect('/'); // Normal applicants shouldn't be in /admin at all
}
