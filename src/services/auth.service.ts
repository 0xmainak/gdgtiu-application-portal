import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { generateOTP, storeOTP, verifyOTP } from '@/lib/auth/otp';
import { createSession } from '@/lib/auth/session';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export class AuthService {
  static async sendOtp(email: string) {
    const emailNormalized = email.toLowerCase().trim();
    const otp = generateOTP();

    await storeOTP(emailNormalized, otp);

    if (process.env.DEBUG === 'true') {
      console.log(`[DEBUG MODE] OTP for ${emailNormalized} is ${otp}`);
      return { success: true, debugOtp: otp };
    }

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: emailNormalized,
      subject: 'Your GDG on campus TIU Login OTP',
      text: `Your OTP is: ${otp}. It will expire in 5 minutes.`,
    });

    if (error) {
      console.error('Resend error:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return { success: true };
  }

  static async verifyOtpAndLogin(email: string, otp: string) {
    const emailNormalized = email.toLowerCase().trim();
    
    await verifyOTP(emailNormalized, otp);

    await dbConnect();
    
    let user = await User.findOne({ emailNormalized });
    if (!user) {
      user = await User.create({
        email: email.trim(),
        emailNormalized,
        onboardingCompleted: false,
      });
    }

    await createSession({
      userId: user.id,
      email: user.emailNormalized,
      role: 'user'
    });

    return { 
      success: true, 
      onboardingCompleted: user.onboardingCompleted 
    };
  }

  static async superadminLogin(password: string) {
    if (password !== process.env.SUPERADMIN_PASSWORD) {
      throw new Error('Invalid superadmin credentials');
    }

    await createSession({
      userId: 'superadmin',
      email: process.env.SUPERADMIN_EMAIL || 'admin@gdgtiu.tech',
      role: 'superadmin'
    });

    return { success: true };
  }
}
