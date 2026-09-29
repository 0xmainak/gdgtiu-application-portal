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
    const { name, description } = await request.json();
    const domain = await DomainService.createDomain(name, description);
    return NextResponse.json(domain);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
