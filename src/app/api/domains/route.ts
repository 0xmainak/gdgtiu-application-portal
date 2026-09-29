import { NextResponse } from 'next/server';
import { DomainService } from '@/services/domain.service';

// Public: powers the teams section of the student site
export async function GET() {
  try {
    const catalog = await DomainService.getPublicCatalog();
    return NextResponse.json(catalog);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
