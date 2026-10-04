import { NextResponse } from 'next/server';
import { ReviewService } from '@/services/review.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { getSession } from '@/lib/auth/session';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (session) {
      const reviewOk = await rateLimit(`ratelimit:review:${session.userId}`, RATE_LIMITS.REVIEW.limit, RATE_LIMITS.REVIEW.window);
      if (!reviewOk) return NextResponse.json({ error: 'Rate limit exceeded for reviews. Please slow down.' }, { status: 429 });
    }

    const { id } = await params;
    const { status, domainIds } = await request.json();
    
    if (!['PENDING', 'SHORTLISTED', 'REJECTED', 'REVIEW_LATER'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const updated = await ReviewService.reviewSubmission(id, status as any, domainIds);
    return NextResponse.json(updated);
  } catch (error: any) {
    if (error.message === 'REVIEW_CONFLICT') {
      return NextResponse.json({ error: 'This application was reviewed by another member. Refreshing...' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
