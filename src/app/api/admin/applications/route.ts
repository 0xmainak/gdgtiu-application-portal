import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { Application } from '@/models/Application';
import { DomainMembership } from '@/models/DomainMembership';
import { Domain } from '@/models/Domain';
import { requireAuth } from '@/lib/auth/guards';

export async function GET() {
  try {
    const { user, session } = await requireAuth();
    await dbConnect();

    let apps;
    await import('@/models/Domain');
    await import('@/models/DomainCategory');

    if (session.role === 'superadmin' || user.isAdmin) {
      apps = await Application.find().populate('domainIds').sort({ createdAt: -1 });
    } else {
      // Domain leads should be able to see all applications because applications are now global
      apps = await Application.find().populate('domainIds').sort({ createdAt: -1 });
    }

    return NextResponse.json(apps);
  } catch (error: any) {
    console.error('Applications GET Error:', error);
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const { user, session } = await requireAuth();
    if (session.role !== 'superadmin' && !user.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { ApplicationService } = await import('@/services/application.service');
    
    const app = await ApplicationService.createApplication(
      body.title,
      body.description,
      body.domainIds,
      new Date(body.startAt),
      new Date(body.endAt),
      body.fields,
      body.whatsappGroupLink
    );

    return NextResponse.json(app);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
