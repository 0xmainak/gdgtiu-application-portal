import { NextResponse } from 'next/server';
import { DomainCategoryService } from '@/services/domain-category.service';

export async function GET() {
  try {
    const categories = await DomainCategoryService.getCategories();
    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const { name } = await request.json();
    const category = await DomainCategoryService.createCategory(name);
    return NextResponse.json(category);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
