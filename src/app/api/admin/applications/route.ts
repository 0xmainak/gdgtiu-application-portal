import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Application } from '@/models/Application';
import { DomainMembership } from '@/models/DomainMembership';
import { requireAuth } from '@/lib/auth/guards';

export async function GET() {
  try {
    const { user, session } = await requireAuth();
    await dbConnect();

    let apps;

    if (session.role === 'superadmin' || user.reportAdmin) {
      apps = await Application.find().populate('domainId').sort({ createdAt: -1 });
    } else {
      const memberships = await DomainMembership.find({ userId: user._id || user.id });
      const domainIds = memberships.map(m => m.domainId);
      
      apps = await Application.find({ domainId: { $in: domainIds } })
        .populate('domainId')
        .sort({ createdAt: -1 });
    }

    return NextResponse.json(apps);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const { user, session } = await requireAuth();
    if (session.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { ApplicationService } = await import('@/services/application.service');
    
    const app = await ApplicationService.createApplication(
      body.title,
      body.description,
      body.domainId,
      new Date(body.startAt),
      new Date(body.endAt),
      body.fields
    );

    return NextResponse.json(app);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
