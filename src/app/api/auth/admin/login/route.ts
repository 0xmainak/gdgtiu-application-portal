import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    // Brute-force protection for the single shared superadmin password
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const ok = await rateLimit(`ratelimit:admin-login:${ip}`, RATE_LIMITS.ADMIN_LOGIN.limit, RATE_LIMITS.ADMIN_LOGIN.window);
    if (!ok) return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });

    const { password } = await request.json();
    
    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const result = await AuthService.superadminLogin(password);
    
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 401 });
  }
}
