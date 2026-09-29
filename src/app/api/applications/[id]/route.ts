import { NextResponse } from 'next/server';
import { ApplicationService } from '@/services/application.service';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { app, version } = await ApplicationService.getApplicationWithVersion(id);

    // An application with no domains selected is open to every (non-archived) domain;
    // otherwise only offer the domains it is recruiting for
    let allDomains: any[] = (app.domainIds as any[]).filter((d) => d && !d.archived);
    if (app.domainIds.length === 0) {
      const { Domain } = await import('@/models/Domain');
      allDomains = await Domain.find({ archived: { $ne: true } });
    }
    allDomains.sort((a, b) => a.name.localeCompare(b.name));

    // Category names let the form group teams by track (Technical, Non-Technical, …)
    const { DomainCategory } = await import('@/models/DomainCategory');
    const categories = await DomainCategory.find({ _id: { $in: allDomains.map((d) => d.categoryId) } })
      .select('name')
      .lean();

    return NextResponse.json({ app, version, allDomains, categories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
}
