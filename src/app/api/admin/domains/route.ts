import { NextResponse } from 'next/server';
import { DomainService } from '@/services/domain.service';

export async function GET() {
  try {
    const domains = await DomainService.getDomains();
    return NextResponse.json(domains);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const { name, description, categoryId } = await request.json();
    if (!categoryId) return NextResponse.json({ error: 'categoryId is required' }, { status: 400 });
    const domain = await DomainService.createDomain(name, categoryId, description);
    return NextResponse.json(domain);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
