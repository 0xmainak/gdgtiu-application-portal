import redis from '@/lib/redis';

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const current = await redis.incr(key);
  if (current === 1) {
    await redis.pexpire(key, windowMs);
  }
  return current <= limit;
}

export const RATE_LIMITS = {
  OTP_SEND: { limit: 3, window: 15 * 60 * 1000 },
  // Per IP. Students on campus Wi-Fi share one public IP, so this must be generous;
  // OTP_SEND (per email) and the OTP attempt counter still stop abuse of a single inbox
  LOGIN: { limit: 150, window: 15 * 60 * 1000 },
  ADMIN_LOGIN: { limit: 5, window: 15 * 60 * 1000 },
  // Counts rejected attempts too (validation errors), and each user can only submit once anyway
  SUBMIT: { limit: 20, window: 15 * 60 * 1000 },
  REVIEW: { limit: 60, window: 60 * 1000 },
  EXPORT: { limit: 10, window: 10 * 60 * 1000 }
};
