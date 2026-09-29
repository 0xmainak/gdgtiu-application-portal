import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = await params;
    const { app, version } = await ApplicationService.getApplicationWithVersion(id);
    const { Domain } = await import('@/models/Domain');
    const allDomains = await Domain.find().sort({ name: 1 });
    return NextResponse.json({ app, version, allDomains });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}
