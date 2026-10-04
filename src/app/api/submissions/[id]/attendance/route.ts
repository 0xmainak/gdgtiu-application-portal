import { NextResponse } from 'next/server';
import { ReviewService } from '@/services/review.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { getSession } from '@/lib/auth/session';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (session) {
      const ok = await rateLimit(`ratelimit:review:${session.userId}`, RATE_LIMITS.REVIEW.limit, RATE_LIMITS.REVIEW.window);
      if (!ok) return NextResponse.json({ error: 'Too many updates. Please slow down.' }, { status: 429 });
    }

    const { id } = await params;
    const { attendance, domainIds } = await request.json();

    if (!['NOT_MARKED', 'ATTENDED', 'NO_SHOW'].includes(attendance)) {
      return NextResponse.json({ error: 'Invalid attendance value' }, { status: 400 });
    }

    const updated = await ReviewService.markAttendance(id, attendance, domainIds);
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
