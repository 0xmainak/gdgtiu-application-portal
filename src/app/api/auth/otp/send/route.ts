import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const loginOk = await rateLimit(`ratelimit:login:${ip}`, RATE_LIMITS.LOGIN.limit, RATE_LIMITS.LOGIN.window);
    if (!loginOk) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

    const { email } = await request.json();
    
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    }

    if (email === (process.env.SUPERADMIN_EMAIL || 'admin@gdgtiu.tech')) {
      return NextResponse.json({ redirect: '/login/admin' });
    }

    const otpOk = await rateLimit(`ratelimit:otp:${email}`, RATE_LIMITS.OTP_SEND.limit, RATE_LIMITS.OTP_SEND.window);
    if (!otpOk) return NextResponse.json({ error: 'Too many OTP requests' }, { status: 429 });

    const result = await AuthService.sendOtp(email);
    
    return NextResponse.json({ success: true, debugOtp: result.debugOtp });
  } catch (error: any) {
    console.error('OTP Send error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
