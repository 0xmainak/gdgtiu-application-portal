import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { requireReportAccess } from '@/lib/auth/guards';
import * as permissions from '@/lib/auth/permissions';

export async function GET() {
  try {
    const { user, session, fullAccess } = await requireReportAccess();
    await dbConnect();
    
    const { Application } = await import('@/models/Application');
    const { Domain } = await import('@/models/Domain');

    const applications = await Application.find().select('title').sort({ createdAt: -1 }).lean();
    let domains = await Domain.find().select('name').sort({ name: 1 }).lean();

    if (!fullAccess) {
      const allowedIds = await permissions.getReviewableDomainIds(user, session);
      if (allowedIds) {
        domains = domains.filter(d => allowedIds.includes(d._id.toString()));
      }
    }

    return NextResponse.json({ applications, domains });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
