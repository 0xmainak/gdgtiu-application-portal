import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Submission } from '@/models/Submission';
import { requireApplicationAccess, requireAuth } from '@/lib/auth/guards';
import * as permissions from '@/lib/auth/permissions';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = await params;
    const { user, session } = await requireAuth();
    await dbConnect();

    await permissions.requireApplicationAccess(user, session, id);

    const url = new URL(request.url);
    const direction = url.searchParams.get('direction') || 'latest';
    const status = url.searchParams.get('status') || 'PENDING';

    const sortOrder = direction === 'latest' ? -1 : 1;

    const query: any = { applicationId: id };
    if (status !== 'ALL') {
      query.status = status;
    }

    await import('@/models/Domain');
    
    const submissions = await Submission.find(query)
      .populate('domainIds')
      .sort({ submittedAt: sortOrder })
      .limit(50); // Pagination simplified for now

    return NextResponse.json(submissions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
