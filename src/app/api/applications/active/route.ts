import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function GET() {
  try {
    const apps = await ApplicationService.getActiveApplications();
    return NextResponse.json(apps);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
