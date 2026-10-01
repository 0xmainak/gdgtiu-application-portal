import dbConnect from '@/lib/db/mongoose';
import { Submission } from '@/models/Submission';
import { AuditLog } from '@/models/AuditLog';
import { requireReportAdmin } from '@/lib/auth/guards';
import { Workbook } from 'exceljs';
import { stringify } from 'csv-stringify/sync';
import { ApplicationField } from '@/types';
import { Types } from 'mongoose';

export type ReportFilters = { applicationId?: string; domainId?: string; status?: string; attendance?: string };

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  REVIEW_LATER: 'Review later',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
};

const ATTENDANCE_LABELS: Record<string, string> = {
  NOT_MARKED: 'Not marked',
  ATTENDED: 'Attended',
  NO_SHOW: 'No-show',
};

// Admins are in India; show times in IST rather than UTC
const formatIST = (d: Date | string) =>
  new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

// Spreadsheet apps execute cells starting with these as formulas (CSV/formula injection)
function safeCell(value: unknown): string | number {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return value;
  const text = String(value);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

export class ReportService {
  /** One row per submission; answer columns are the union of every form field seen (by label). */
  private static async buildRows(filters: ReportFilters) {
    await dbConnect();
    await import('@/models/Domain');
    await import('@/models/Application');

    const query: Record<string, unknown> = {};
    if (filters.applicationId && Types.ObjectId.isValid(filters.applicationId)) query.applicationId = filters.applicationId;
    if (filters.domainId && Types.ObjectId.isValid(filters.domainId)) query.domainIds = filters.domainId;
    if (filters.status && STATUS_LABELS[filters.status]) query.status = filters.status;
    if (filters.attendance === 'ATTENDED' || filters.attendance === 'NO_SHOW') query.attendance = filters.attendance;
    else if (filters.attendance === 'NOT_MARKED') query.attendance = { $nin: ['ATTENDED', 'NO_SHOW'] };

    const submissions = await Submission.find(query)
      .populate('applicationId', 'title')
      .populate('domainIds', 'name')
      .sort({ submittedAt: 1 })
      .lean();

    // Stable answer columns: first-seen order across all field snapshots, merged by label
    const answerColumns: string[] = [];
    for (const sub of submissions) {
      for (const field of [...((sub.fieldSnapshot as ApplicationField[]) ?? [])].sort((a, b) => a.order - b.order)) {
        if (!answerColumns.includes(field.label)) answerColumns.push(field.label);
      }
    }

    const header = ['Submitted at (IST)', 'Status', 'Interview attendance', 'Name', 'Account email', 'Passout year', 'Application', 'Teams', ...answerColumns];

    const rows = submissions.map((sub: any) => {
      const byLabel: Record<string, unknown> = {};
      for (const field of (sub.fieldSnapshot as ApplicationField[]) ?? []) {
        byLabel[field.label] = sub.answers?.[field.id];
      }
      return [
        formatIST(sub.submittedAt),
        STATUS_LABELS[sub.status] ?? sub.status,
        sub.status === 'SHORTLISTED' ? ATTENDANCE_LABELS[sub.attendance ?? 'NOT_MARKED'] : '',
        sub.applicantSnapshot?.name,
        sub.applicantSnapshot?.email,
        sub.applicantSnapshot?.passoutYear,
        sub.applicationId?.title ?? '',
        (sub.domainIds ?? []).map((d: any) => d?.name).filter(Boolean).join(', '),
        ...answerColumns.map((label) => label in byLabel ? byLabel[label] : 'NA'),
      ].map(safeCell);
    });

    return { header, rows };
  }

  private static async audit(format: string, filters: ReportFilters, count: number) {
    const { user } = await requireReportAdmin();
    await AuditLog.create({
      action: 'REPORT_EXPORTED',
      entityType: 'REPORT',
      actorId: user._id || user.id,
      metadata: { format, ...filters, rows: count },
    });
  }

  static async exportXLSX(filters: ReportFilters = {}) {
    await requireReportAdmin();
    const { header, rows } = await this.buildRows(filters);
    await this.audit('xlsx', filters, rows.length);

    const wb = new Workbook();
    const ws = wb.addWorksheet('Submissions', { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.addRow(header);
    ws.getRow(1).font = { bold: true };
    for (const row of rows) ws.addRow(row);
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: header.length } };
    ws.columns.forEach((col, i) => {
      const longest = Math.max(header[i].length, ...rows.map((r) => String(r[i] ?? '').length));
      col.width = Math.min(Math.max(longest + 2, 10), 60);
    });
    return await wb.xlsx.writeBuffer();
  }

  static async exportCSV(filters: ReportFilters = {}) {
    await requireReportAdmin();
    const { header, rows } = await this.buildRows(filters);
    await this.audit('csv', filters, rows.length);
    // BOM so Excel opens UTF-8 names correctly
    return `﻿${stringify([header, ...rows])}`;
  }
}
