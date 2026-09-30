import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Submission } from '@/models/Submission';
import { requireAuth } from '@/lib/auth/guards';
import * as permissions from '@/lib/auth/permissions';

const PAGE_SIZE = 20;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { user, session } = await requireAuth();
    await dbConnect();

    await permissions.requireApplicationAccess(user, session, id);

    const url = new URL(request.url);
    const direction = url.searchParams.get('direction') || 'latest';
    const status = url.searchParams.get('status') || 'PENDING';
    const domainId = url.searchParams.get('domainId');
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);

    const query: any = { applicationId: id };
    if (status !== 'ALL') {
      query.status = status;
    }

    // Interview attendance (submissions created before this feature have no value = not marked)
    const attendance = url.searchParams.get('attendance');
    if (attendance === 'ATTENDED' || attendance === 'NO_SHOW') query.attendance = attendance;
    else if (attendance === 'NOT_MARKED') query.attendance = { $nin: ['ATTENDED', 'NO_SHOW'] };

    // Team members only see applicants who picked one of their teams
    const allowed = await permissions.getReviewableDomainIds(user, session);
    if (allowed) {
      const scoped = domainId ? allowed.filter((d) => d === domainId) : allowed;
      query.domainIds = { $in: scoped };
    } else if (domainId) {
      query.domainIds = domainId;
    }

    await import('@/models/Domain');

    const [submissions, total] = await Promise.all([
      Submission.find(query)
        .populate('domainIds', 'name')
        .sort({ submittedAt: direction === 'latest' ? -1 : 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE),
      Submission.countDocuments(query),
    ]);

    return NextResponse.json(submissions, {
      headers: { 'X-Total-Count': String(total), 'X-Page-Size': String(PAGE_SIZE) },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
