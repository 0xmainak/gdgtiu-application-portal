import { NextResponse } from 'next/server';
import { ReportService } from '@/services/report.service';
import { rateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { getSession } from '@/lib/auth/session';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (session) {
      const exportOk = await rateLimit(`ratelimit:export:${session.userId}`, RATE_LIMITS.EXPORT.limit, RATE_LIMITS.EXPORT.window);
      if (!exportOk) return NextResponse.json({ error: 'Rate limit exceeded for exports. Please wait.' }, { status: 429 });
    }

    const url = new URL(request.url);
    const format = url.searchParams.get('format') || 'csv';
    const appId = url.searchParams.get('applicationId') || undefined;
    const domainId = url.searchParams.get('domainId') || undefined;

    if (format === 'csv') {
      const csv = await ReportService.exportCSV(appId, domainId);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="gdg-tiu-report-${Date.now()}.csv"`,
        },
      });
    } else if (format === 'xlsx') {
      const xlsx = await ReportService.exportXLSX(appId, domainId);
      return new NextResponse(xlsx, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="gdg-tiu-report-${Date.now()}.xlsx"`,
        },
      });
    }

    return NextResponse.json({ error: 'Invalid format' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
