'use client';

import { use, useCallback, useEffect, useState } from 'react';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  REVIEW_LATER: 'bg-yellow-100 text-yellow-800',
  SHORTLISTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-700',
};
const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  REVIEW_LATER: 'Review later',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
};

const ATTENDANCE_STYLES: Record<string, { label: string; cls: string }> = {
  NOT_MARKED: { label: 'Attendance not marked', cls: 'bg-gray-100 text-gray-600' },
  ATTENDED: { label: 'Attended interview', cls: 'bg-emerald-100 text-emerald-800' },
  NO_SHOW: { label: 'No-show', cls: 'bg-orange-100 text-orange-800' },
};

export default function ReviewDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [domains, setDomains] = useState<{ _id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState('earliest');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [domainFilter, setDomainFilter] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchSubmissions = useCallback(() => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ direction, status: statusFilter, page: String(page) });
    if (domainFilter) qs.set('domainId', domainFilter);
    if (attendanceFilter && statusFilter === 'SHORTLISTED') qs.set('attendance', attendanceFilter);
    fetch(`/api/applications/${id}/reviews?${qs}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load submissions');
        setSubmissions(data);
        setTotal(Number(res.headers.get('X-Total-Count') ?? data.length));
        setPageSize(Number(res.headers.get('X-Page-Size') ?? 20));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, direction, statusFilter, domainFilter, attendanceFilter, page]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  // Team filter options: the teams this application recruits for (all teams if none selected)
  useEffect(() => {
    fetch(`/api/applications/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data?.allDomains && setDomains(data.allDomains));
  }, [id]);

  const changeFilter = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    setter(e.target.value);
    setPage(1);
  };

  const handleReview = async (submissionId: string, status: string) => {
    setBusyId(submissionId);
    try {
      const res = await fetch(`/api/submissions/${submissionId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (statusFilter !== 'ALL' && statusFilter !== status) {
        // It no longer matches this list: drop it and keep the count honest
        setSubmissions((subs) => subs.filter((s) => s._id !== submissionId));
        setTotal((t) => t - 1);
      } else {
        setSubmissions((subs) => subs.map((s) => (s._id === submissionId ? { ...s, status: data.status } : s)));
      }
    } catch (err: any) {
      alert(err.message);
      fetchSubmissions();
    } finally {
      setBusyId(null);
    }
  };

  const handleAttendance = async (submissionId: string, attendance: string) => {
    setBusyId(submissionId);
    try {
      const res = await fetch(`/api/submissions/${submissionId}/attendance`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendance }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (attendanceFilter && attendanceFilter !== attendance) {
        setSubmissions((subs) => subs.filter((s) => s._id !== submissionId));
        setTotal((t) => t - 1);
      } else {
        setSubmissions((subs) => subs.map((s) => (s._id === submissionId ? { ...s, attendance: data.attendance } : s)));
      }
    } catch (err: any) {
      alert(err.message);
      fetchSubmissions();
    } finally {
      setBusyId(null);
    }
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const selectClass = 'border border-gray-300 rounded shadow-sm p-2 bg-white text-gray-900 text-sm';

  return (
    <div className="p-8 h-screen flex flex-col">
      <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Review applicants</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? 'Loading…' : `${total} ${total === 1 ? 'applicant' : 'applicants'} match these filters`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={statusFilter} onChange={changeFilter(setStatusFilter)} className={selectClass} aria-label="Status">
            <option value="PENDING">Pending</option>
            <option value="REVIEW_LATER">Review later</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All statuses</option>
          </select>
          {statusFilter === 'SHORTLISTED' && (
            <select value={attendanceFilter} onChange={changeFilter(setAttendanceFilter)} className={selectClass} aria-label="Interview attendance">
              <option value="">Any attendance</option>
              <option value="NOT_MARKED">Not marked</option>
              <option value="ATTENDED">Attended</option>
              <option value="NO_SHOW">No-show</option>
            </select>
          )}
          <select value={domainFilter} onChange={changeFilter(setDomainFilter)} className={selectClass} aria-label="Team">
            <option value="">All teams</option>
            {domains.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
          <select value={direction} onChange={changeFilter(setDirection)} className={selectClass} aria-label="Sort">
            <option value="earliest">Oldest first</option>
            <option value="latest">Newest first</option>
          </select>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded mb-6">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading submissions…</p>
      ) : submissions.length === 0 ? (
        <div className="bg-white p-8 rounded shadow text-center text-gray-500">No applicants match these filters.</div>
      ) : (
        <div className="flex-1 overflow-auto bg-gray-50 rounded-lg p-4 space-y-6">
          {submissions.map((sub) => (
            <div key={sub._id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex justify-between items-start gap-4 mb-6 border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold">{sub.applicantSnapshot?.name}</h2>
                  <p className="text-gray-500">
                    {sub.applicantSnapshot?.email} · Passout {sub.applicantSnapshot?.passoutYear}
                  </p>
                  {sub.domainIds?.length > 0 && (
                    <p className="text-sm font-medium text-blue-600 mt-1">
                      Teams: {sub.domainIds.map((d: any) => d.name).join(', ')}
                    </p>
                  )}
                </div>
                <div className="text-sm text-gray-500 text-right shrink-0">
                  <p>Submitted {new Date(sub.submittedAt).toLocaleString('en-IN')}</p>
                  <span className={`inline-block mt-2 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[sub.status] ?? ''}`}>
                    {STATUS_LABELS[sub.status] ?? sub.status}
                  </span>
                  {sub.status === 'SHORTLISTED' && (
                    <span className={`block w-fit ml-auto mt-2 px-2.5 py-1 rounded-full text-xs font-semibold ${ATTENDANCE_STYLES[sub.attendance ?? 'NOT_MARKED'].cls}`}>
                      {ATTENDANCE_STYLES[sub.attendance ?? 'NOT_MARKED'].label}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-4 mb-6">
                {sub.fieldSnapshot?.map((field: any) => (
                  <div key={field.id}>
                    <h3 className="text-sm font-semibold text-gray-700">{field.label}</h3>
                    <p className="mt-1 text-gray-900 bg-gray-50 p-3 rounded border border-gray-100 whitespace-pre-wrap break-words">
                      {!sub.answers?.[field.id] ? (
                        <span className="text-gray-400 italic">No answer provided</span>
                      ) : field.type === 'URL' && /^https?:\/\//i.test(sub.answers[field.id]) ? (
                        <a
                          href={sub.answers[field.id]}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="text-blue-600 underline hover:text-blue-800"
                        >
                          {sub.answers[field.id]}
                        </a>
                      ) : (
                        sub.answers[field.id]
                      )}
                    </p>
                  </div>
                ))}
              </div>

              {sub.status === 'SHORTLISTED' && (
                <div className="flex flex-wrap items-center gap-3 pt-4 mb-4 border-t border-gray-100">
                  <span className="text-sm font-semibold text-gray-700 mr-1">Interview:</span>
                  {[
                    { value: 'ATTENDED', label: 'Mark attended', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                    { value: 'NO_SHOW', label: 'Mark no-show', cls: 'bg-orange-500 hover:bg-orange-600 text-white' },
                    { value: 'NOT_MARKED', label: 'Clear', cls: 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-800' },
                  ]
                    .filter((a) => a.value !== (sub.attendance ?? 'NOT_MARKED'))
                    .map((a) => (
                      <button
                        key={a.value}
                        type="button"
                        disabled={busyId === sub._id}
                        onClick={() => handleAttendance(sub._id, a.value)}
                        className={`px-4 py-2 rounded text-sm disabled:opacity-50 ${a.cls}`}
                      >
                        {a.label}
                      </button>
                    ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
                {[
                  { status: 'SHORTLISTED', label: 'Shortlist', cls: 'bg-green-600 hover:bg-green-700 text-white' },
                  { status: 'REJECTED', label: 'Reject', cls: 'bg-red-600 hover:bg-red-700 text-white' },
                  { status: 'REVIEW_LATER', label: 'Review later', cls: 'bg-yellow-500 hover:bg-yellow-600 text-white' },
                  { status: 'PENDING', label: 'Move to pending', cls: 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-800' },
                ]
                  .filter((a) => a.status !== sub.status)
                  .map((a) => (
                    <button
                      key={a.status}
                      type="button"
                      disabled={busyId === sub._id}
                      onClick={() => handleReview(sub._id, a.status)}
                      className={`px-4 py-2 rounded disabled:opacity-50 ${a.cls}`}
                    >
                      {a.label}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {total > pageSize && (
        <div className="flex items-center justify-between pt-4 text-sm text-gray-600">
          <span>
            Showing {from}–{to} of {total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded border border-gray-300 bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 py-1.5">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded border border-gray-300 bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
