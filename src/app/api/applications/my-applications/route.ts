import { NextResponse } from 'next/server';
import { SubmissionService } from '@/services/submission.service';

export async function GET() {
  try {
    const submissions = await SubmissionService.getMySubmissions();
    return NextResponse.json(submissions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
