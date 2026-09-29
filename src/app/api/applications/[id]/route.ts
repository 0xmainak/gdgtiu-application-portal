import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { app, version } = await ApplicationService.getApplicationWithVersion(id);
    // Only offer the domains this application is recruiting for (populated by getApplicationWithVersion)
    const allDomains = (app.domainIds as any[])
      .filter((d) => d && !d.archived)
      .sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json({ app, version, allDomains });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}
