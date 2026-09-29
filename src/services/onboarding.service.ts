import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { requireAuth } from '@/lib/auth/guards';

export class OnboardingService {
  static async completeOnboarding(name: string, passoutYear: number) {
    const { user, session } = await requireAuth();

    if (session.role === 'superadmin') {
      return { success: true };
    }

    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new Error('Name is required');
    }

    if (!passoutYear || !Number.isInteger(passoutYear) || passoutYear < 2020 || passoutYear > 2035) {
      throw new Error('Valid passout year is required');
    }

    await dbConnect();
    
    await User.findByIdAndUpdate(user._id || user.id, {
      $set: {
        name: name.trim(),
        passoutYear,
        onboardingCompleted: true
      }
    });

    return { success: true };
  }
}
