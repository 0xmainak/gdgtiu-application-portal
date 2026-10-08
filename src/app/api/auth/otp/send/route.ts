import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    // First entry is the client; later ones are proxies
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const loginOk = await rateLimit(`ratelimit:login:${ip}`, RATE_LIMITS.LOGIN.limit, RATE_LIMITS.LOGIN.window);
    if (!loginOk) {
      return NextResponse.json({ error: 'Too many sign-in attempts from this network. Please try again in a few minutes.' }, { status: 429 });
    }

    const { email: rawEmail } = await request.json();
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (email === (process.env.SUPERADMIN_EMAIL || 'admin@gdgtiu.tech').toLowerCase()) {
      return NextResponse.json({ redirect: '/login/admin' });
    }

    const otpOk = await rateLimit(`ratelimit:otp:${email}`, RATE_LIMITS.OTP_SEND.limit, RATE_LIMITS.OTP_SEND.window);
    if (!otpOk) {
      return NextResponse.json({ error: 'You have requested too many codes. Please wait 15 minutes and try again.' }, { status: 429 });
    }

    const result = await AuthService.sendOtp(email);

    if ('bypassed' in result && result.bypassed) {
      return NextResponse.json({ success: true, bypassed: true, onboardingCompleted: result.onboardingCompleted });
    }

    return NextResponse.json({ success: true, debugOtp: result.debugOtp });
  } catch (error: any) {
    console.error('OTP Send error:', error);
    return NextResponse.json({ error: 'We could not send the code right now. Please try again shortly.' }, { status: 500 });
  }
}
