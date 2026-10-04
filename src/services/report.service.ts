import dbConnect from '@/lib/db/mongoose';
import { Submission } from '@/models/Submission';
import { AuditLog } from '@/models/AuditLog';
import { requireReportAccess } from '@/lib/auth/guards';
import * as permissions from '@/lib/auth/permissions';
import { Workbook } from 'exceljs';
import { stringify } from 'csv-stringify/sync';
import { ApplicationField } from '@/types';
import { Types } from 'mongoose';

export type ReportFilters = { applicationId?: string; domainIds?: string; status?: string; attendance?: string };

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
  private static async buildRows(filters: ReportFilters, auth: { user: any, session: any, fullAccess: boolean }) {
    await dbConnect();
    await import('@/models/Domain');
    await import('@/models/Application');

    const query: Record<string, unknown> = {};
    if (filters.applicationId && Types.ObjectId.isValid(filters.applicationId)) query.applicationId = filters.applicationId;
    
    let scopedDomains: string[] | null = null;
    
    if (!auth.fullAccess) {
      const allowed = await permissions.getReviewableDomainIds(auth.user, auth.session);
      if (allowed) {
        if (filters.domainIds) {
          const selected = filters.domainIds.split(',').filter(id => Types.ObjectId.isValid(id) && allowed.includes(id));
          scopedDomains = selected.length > 0 ? selected : allowed;
        } else {
          scopedDomains = allowed;
        }
      }
    } else if (filters.domainIds) {
      const selected = filters.domainIds.split(',').filter(id => Types.ObjectId.isValid(id));
      if (selected.length > 0) {
        scopedDomains = selected;
      }
    }

    if (scopedDomains) {
      query.domainIds = { $in: scopedDomains };
    }

    if (filters.status && STATUS_LABELS[filters.status]) {
      const status = filters.status;
      if (scopedDomains && scopedDomains.length > 0) {
        query.$or = scopedDomains.map(dId => ({
          $or: [
            { domainReviews: { $elemMatch: { domainId: dId, status } } },
            { domainReviews: { $not: { $elemMatch: { domainId: dId } } }, status }
          ]
        }));
      } else {
        query.$or = [
          { domainReviews: { $elemMatch: { status } } },
          { status }
        ];
      }
    }

    if (filters.attendance) {
      const attendance = filters.attendance;
      const isNotMarked = attendance === 'NOT_MARKED';
      const targetAtt = isNotMarked ? { $nin: ['ATTENDED', 'NO_SHOW'] } : attendance;
      
      const attQuery = scopedDomains && scopedDomains.length > 0 
        ? {
            $or: scopedDomains.map(dId => ({
              $or: [
                { domainReviews: { $elemMatch: { domainId: dId, attendance: targetAtt } } },
                { domainReviews: { $not: { $elemMatch: { domainId: dId } } }, attendance: targetAtt }
              ]
            }))
          }
        : {
            $or: [
              { domainReviews: { $elemMatch: { attendance: targetAtt } } },
              { attendance: targetAtt }
            ]
          };

      if (query.$or) {
        query.$and = [ { $or: query.$or }, attQuery ];
        delete query.$or;
      } else {
        Object.assign(query, attQuery);
      }
    }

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

      // Calculate the displayed status and attendance dynamically based on scopedDomains if provided, 
      // or show all domain reviews
      let displayStatus = '';
      let displayAttendance = '';
      
      const relevantDomains = scopedDomains && scopedDomains.length > 0 
        ? (sub.domainIds ?? []).filter((d: any) => scopedDomains!.includes(d._id.toString()))
        : (sub.domainIds ?? []);

      if (relevantDomains.length === 1) {
        const dId = relevantDomains[0]._id.toString();
        const dr = (sub.domainReviews || []).find((r: any) => r.domainId.toString() === dId);
        const st = dr ? dr.status : (sub.status || 'PENDING');
        const att = dr ? dr.attendance : (sub.attendance || 'NOT_MARKED');
        
        displayStatus = STATUS_LABELS[st] ?? st;
        displayAttendance = st === 'SHORTLISTED' ? (ATTENDANCE_LABELS[att] ?? att) : '';
      } else if (relevantDomains.length > 1) {
        displayStatus = relevantDomains.map((d: any) => {
          const dr = (sub.domainReviews || []).find((r: any) => r.domainId.toString() === d._id.toString());
          const st = dr ? dr.status : (sub.status || 'PENDING');
          return `${d.name}: ${STATUS_LABELS[st] ?? st}`;
        }).join(' | ');

        displayAttendance = relevantDomains.map((d: any) => {
          const dr = (sub.domainReviews || []).find((r: any) => r.domainId.toString() === d._id.toString());
          const st = dr ? dr.status : (sub.status || 'PENDING');
          const att = dr ? dr.attendance : (sub.attendance || 'NOT_MARKED');
          return st === 'SHORTLISTED' ? `${d.name}: ${ATTENDANCE_LABELS[att] ?? att}` : null;
        }).filter(Boolean).join(' | ');
      } else {
        displayStatus = STATUS_LABELS[sub.status] ?? sub.status;
        displayAttendance = sub.status === 'SHORTLISTED' ? ATTENDANCE_LABELS[sub.attendance ?? 'NOT_MARKED'] : '';
      }

      return [
        formatIST(sub.submittedAt),
        displayStatus,
        displayAttendance,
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

  private static async audit(format: string, filters: ReportFilters, count: number, user: any) {
    await AuditLog.create({
      action: 'REPORT_EXPORTED',
      entityType: 'REPORT',
      actorId: user._id || user.id,
      metadata: { format, ...filters, rows: count },
    });
  }

  static async exportXLSX(filters: ReportFilters = {}) {
    const auth = await requireReportAccess();
    const { header, rows } = await this.buildRows(filters, auth);
    await this.audit('xlsx', filters, rows.length, auth.user);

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
    const auth = await requireReportAccess();
    const { header, rows } = await this.buildRows(filters, auth);
    await this.audit('csv', filters, rows.length, auth.user);
    // BOM so Excel opens UTF-8 names correctly
    return `\uFEFF${stringify([header, ...rows])}`;
  }

  static async generateWhatsAppText(filters: ReportFilters = {}) {
    const auth = await requireReportAccess();
    await dbConnect();
    await import('@/models/Domain');
    await import('@/models/Application');

    const query: Record<string, unknown> = {};
    if (filters.applicationId && Types.ObjectId.isValid(filters.applicationId)) {
      query.applicationId = filters.applicationId;
    }

    let scopedDomains: string[] | null = null;
    if (!auth.fullAccess) {
      const allowed = await permissions.getReviewableDomainIds(auth.user, auth.session);
      if (allowed) {
        if (filters.domainIds) {
          const selected = filters.domainIds.split(',').filter(id => Types.ObjectId.isValid(id) && allowed.includes(id));
          scopedDomains = selected.length > 0 ? selected : allowed;
        } else {
          scopedDomains = allowed;
        }
      }
    } else if (filters.domainIds) {
      const selected = filters.domainIds.split(',').filter(id => Types.ObjectId.isValid(id));
      if (selected.length > 0) {
        scopedDomains = selected;
      }
    }

    if (scopedDomains && scopedDomains.length > 0) {
      query.$or = scopedDomains.map(dId => ({
        $or: [
          { domainReviews: { $elemMatch: { domainId: dId, status: 'SHORTLISTED' } } },
          { domainReviews: { $not: { $elemMatch: { domainId: dId } } }, status: 'SHORTLISTED', domainIds: dId }
        ]
      }));
    } else {
      query.$or = [
        { domainReviews: { $elemMatch: { status: 'SHORTLISTED' } } },
        { status: 'SHORTLISTED' }
      ];
    }

    const submissions = await Submission.find(query)
      .populate('domainIds', 'name')
      .sort({ submittedAt: 1 })
      .lean();

    const byDomain: Record<string, string[]> = {};
    for (const sub of submissions) {
      const name = sub.applicantSnapshot?.name || 'Unknown';
      let department = 'N/A';
      for (const field of (sub.fieldSnapshot as ApplicationField[] || [])) {
        const label = field.label.toLowerCase();
        if (label.includes('department') || label.includes('branch') || label.includes('stream')) {
          department = String(sub.answers?.[field.id] || 'N/A');
          break;
        }
      }

      const candidateInfo = `${name} (${department})`;

      const relevantDomains = scopedDomains && scopedDomains.length > 0
        ? (sub.domainIds || []).filter((d: any) => scopedDomains!.includes(d._id.toString()))
        : (sub.domainIds || []);

      for (const d of relevantDomains as any[]) {
        const dr = (sub.domainReviews || []).find((r: any) => r.domainId.toString() === d._id.toString());
        const st = dr ? dr.status : sub.status;
        if (st === 'SHORTLISTED') {
          if (!byDomain[d.name]) byDomain[d.name] = [];
          byDomain[d.name].push(candidateInfo);
        }
      }
    }

    let text = '';
    for (const [domain, candidates] of Object.entries(byDomain)) {
      text += `Shortlisted candidates for ${domain}:\n`;
      candidates.forEach((c, idx) => {
        text += `${idx + 1}. ${c}\n`;
      });
      text += '\n';
    }

    await this.audit('whatsapp', filters, submissions.length, auth.user);
    return text.trim() || 'No shortlisted candidates found.';
  }
}
