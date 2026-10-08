import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { generateOTP, storeOTP, verifyOTP } from '@/lib/auth/otp';
import { createSession } from '@/lib/auth/session';
import { DomainMembership } from '@/models/DomainMembership';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export class AuthService {
  static async sendOtp(email: string) {
    const emailNormalized = email.toLowerCase().trim();
    
    const emailVerification = (process.env.EMAIL_VERIFICATION || 'true').trim().toLowerCase() === 'true';

    let needsOtp = true;
    if (!emailVerification) {
      await dbConnect();
      const user = await User.findOne({ emailNormalized });
      if (user) {
        if (user.isAdmin || user.reportAdmin) {
          needsOtp = true;
        } else {
          const membership = await DomainMembership.findOne({ userId: user._id });
          needsOtp = !!membership;
        }
      } else {
        needsOtp = false;
      }
    }

    if (!needsOtp) {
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

      return { success: true, bypassed: true, onboardingCompleted: user.onboardingCompleted };
    }

    const otp = generateOTP();

    await storeOTP(emailNormalized, otp);

    if (process.env.DEBUG === 'true') {
      console.log(`[DEBUG MODE] OTP for ${emailNormalized} is ${otp}`);
      return { success: true, debugOtp: otp };
    }

    const { data, error } = await resend.emails.send({
      from: 'GDG on Campus TIU <mail@gdgtiu.tech>',
      to: emailNormalized,
      subject: `${otp} is your GDG on Campus TIU sign-in code`,
      // Plain-text alternative: HTML-only mail is a common spam signal
      text: `Your GDG on Campus TIU verification code is ${otp}. It expires in 5 minutes. If you didn't request this, you can ignore this email.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; text-align: center; background-color: #ffffff;">
          <h1 style="color: #4285F4; font-size: 28px; margin-bottom: 10px; font-weight: 700;">GDG on Campus TIU</h1>
          <p style="color: #4b5563; font-size: 16px; line-height: 24px; margin-bottom: 32px;">
            Please use the verification code below to securely sign in to your account.
          </p>
          <div style="background-color: #f3f4f6; border-radius: 12px; padding: 24px; margin-bottom: 32px; letter-spacing: 8px; font-size: 36px; font-weight: 800; color: #111827; display: inline-block;">
            ${otp}
          </div>
          <p style="color: #6b7280; font-size: 14px; margin-bottom: 40px;">
            This code will expire in 5 minutes. If you didn't request this, you can safely ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0 0 32px 0;" />
          <p style="color: #9ca3af; font-size: 12px; line-height: 18px;">
            &copy; ${new Date().getFullYear()} GDG on Campus TIU.<br />
          </p>
        </div>
      `,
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
