import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    if (body.status) {
      await ApplicationService.updateApplicationStatus(id, body.status);
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, description, domainIds, startAt, endAt, fields, whatsappGroupLink } = body;
    const app = await ApplicationService.updateApplication(
      id,
      title,
      description,
      domainIds || [],
      new Date(startAt),
      new Date(endAt),
      fields || [],
      whatsappGroupLink
    );
    return NextResponse.json({ success: true, app });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await ApplicationService.deleteApplication(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
