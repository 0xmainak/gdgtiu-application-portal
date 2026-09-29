import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = await params;
    const { app, version } = await ApplicationService.getApplicationWithVersion(id);
    return NextResponse.json({ app, version });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}
