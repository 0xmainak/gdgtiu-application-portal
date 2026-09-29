import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';

export async function GET() {
  try {
    const session = await getSession();
    
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    // Profile fields (used for form autofill) live on the User document, not the session
    let profile: { name?: string; passoutYear?: number } = {};
    if (session.role !== 'superadmin') {
      await dbConnect();
      const user = await User.findById(session.userId).select('name passoutYear').lean();
      if (user) profile = { name: user.name, passoutYear: user.passoutYear };
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.userId,
        email: session.email,
        role: session.role,
        name: profile.name,
        passoutYear: profile.passoutYear
      }
    });
  } catch (error: any) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
