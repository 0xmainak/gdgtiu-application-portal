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
  LOGIN: { limit: 10, window: 15 * 60 * 1000 },
  SUBMIT: { limit: 5, window: 15 * 60 * 1000 },
  REVIEW: { limit: 60, window: 60 * 1000 },
  EXPORT: { limit: 10, window: 10 * 60 * 1000 }
};
