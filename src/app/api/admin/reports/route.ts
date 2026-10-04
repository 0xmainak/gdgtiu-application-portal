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
    const filters = {
      applicationId: url.searchParams.get('applicationId') || undefined,
      domainIds: url.searchParams.get('domainIds') || undefined,
      status: url.searchParams.get('status') || undefined,
      attendance: url.searchParams.get('attendance') || undefined,
    };
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const csv = await ReportService.exportCSV(filters);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="gdg-tiu-submissions-${stamp}.csv"`,
        },
      });
    } else if (format === 'xlsx') {
      const xlsx = await ReportService.exportXLSX(filters);
      return new NextResponse(xlsx as ArrayBuffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="gdg-tiu-submissions-${stamp}.xlsx"`,
        },
      });
    } else if (format === 'whatsapp') {
      const text = await ReportService.generateWhatsAppText(filters);
      return NextResponse.json({ text });
    }

    return NextResponse.json({ error: 'Invalid format' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
