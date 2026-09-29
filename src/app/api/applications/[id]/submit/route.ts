import { NextResponse } from 'next/server';
import { SubmissionService } from '@/services/submission.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { getSession } from '@/lib/auth/session';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getSession();
    if (session) {
      const submitOk = await rateLimit(`ratelimit:submit:${session.userId}:${id}`, RATE_LIMITS.SUBMIT.limit, RATE_LIMITS.SUBMIT.window);
      if (!submitOk) return NextResponse.json({ error: 'Too many submissions. Please wait.' }, { status: 429 });
    }

    const body = await request.json();
    const submission = await SubmissionService.submitApplication(id, body);
    return NextResponse.json({ success: true, submissionId: submission._id });
  } catch (error: any) {
    if (error.message === 'ALREADY_SUBMITTED') {
      return NextResponse.json({ error: 'You have already submitted an application.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
