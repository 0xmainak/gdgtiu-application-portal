import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';

const OTP_ERRORS: Record<string, string> = {
  OTP_EXPIRED: 'This code has expired. Please request a new one.',
  INVALID_OTP: 'That code is incorrect. Please check it and try again.',
  OTP_RATE_LIMITED: 'Too many incorrect attempts. Please request a new code.',
};

export async function POST(request: Request) {
  try {
    const { email, otp } = await request.json();
    
    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and OTP are required' }, { status: 400 });
    }

    const result = await AuthService.verifyOtpAndLogin(email, otp);
    
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('OTP Verify error:', error);
    const message = OTP_ERRORS[error.message] ?? 'Something went wrong. Please try again.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
