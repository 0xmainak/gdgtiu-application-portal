import crypto from 'crypto';
import redis from '@/lib/redis';

export function generateOTP(): string {
  // Generate 6-digit OTP
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function hashOTP(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function storeOTP(emailNormalized: string, otp: string): Promise<void> {
  const hashed = hashOTP(otp);
  const key = `otp:login:${emailNormalized}`;
  const attemptsKey = `otp:attempts:${emailNormalized}`;
  
  // Store hashed OTP with 5 mins TTL
  await redis.set(key, hashed, 'EX', 300);
  // Reset attempts
  await redis.set(attemptsKey, 0, 'EX', 300);
}

export async function verifyOTP(emailNormalized: string, otp: string): Promise<boolean> {
  const key = `otp:login:${emailNormalized}`;
  const attemptsKey = `otp:attempts:${emailNormalized}`;
  
  const [hashed, attempts] = await Promise.all([
    redis.get(key),
    redis.get(attemptsKey)
  ]);

  if (!hashed) {
    throw new Error('OTP_EXPIRED');
  }

  if (attempts && parseInt(attempts, 10) >= 5) {
    throw new Error('OTP_RATE_LIMITED');
  }

  const inputHashed = hashOTP(otp);
  if (hashed !== inputHashed) {
    await redis.incr(attemptsKey);
    throw new Error('INVALID_OTP');
  }

  // OTP verified, invalidate it
  await redis.del(key);
  await redis.del(attemptsKey);
  
  return true;
}
