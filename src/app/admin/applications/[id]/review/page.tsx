'use client';

import { use, useCallback, useEffect, useState } from 'react';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-stone-100 text-stone-700 border border-stone-200',
  REVIEW_LATER: 'bg-amber-100 text-amber-800 border border-amber-200',
  SHORTLISTED: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-800 border border-rose-200',
};
const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  REVIEW_LATER: 'Review later',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Rejected',
};

const ATTENDANCE_STYLES: Record<string, { label: string; cls: string }> = {
  NOT_MARKED: { label: 'Attendance not marked', cls: 'bg-stone-100 text-stone-600 border border-stone-200' },
  ATTENDED: { label: 'Attended interview', cls: 'bg-teal-100 text-teal-800 border border-teal-200' },
  NO_SHOW: { label: 'No-show', cls: 'bg-orange-100 text-orange-800 border border-orange-200' },
};

const getDomainStatuses = (sub: any) => {
  const statuses: Record<string, string> = {};
  const attendances: Record<string, string> = {};

  if (sub.history) {
    for (const log of sub.history) {
      if (!log.metadata?.domainIds) continue;
      if (log.action === 'REVIEW_STATUS_CHANGED') {
        for (const dId of log.metadata.domainIds) {
          if (!statuses[dId]) statuses[dId] = log.metadata.newStatus;
        }
      } else if (log.action === 'ATTENDANCE_MARKED') {
        for (const dId of log.metadata.domainIds) {
          if (!attendances[dId]) attendances[dId] = log.metadata.attendance;
        }
      }
    }
  }

  const fallbackStatus = sub.status || 'PENDING';
  const fallbackAttendance = sub.attendance || 'NOT_MARKED';

  if (sub.domainIds) {
    for (const d of sub.domainIds) {
      if (!statuses[d._id]) statuses[d._id] = fallbackStatus;
      if (!attendances[d._id]) attendances[d._id] = fallbackAttendance;
    }
  }

  return { statuses, attendances };
};

export default function ReviewDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [domains, setDomains] = useState<{ _id: string; name: string }[]>([]);
  const [allowedDomainIds, setAllowedDomainIds] = useState<string[] | null>(null);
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
  
  const [actionModal, setActionModal] = useState<{
    subId: string;
    type: 'review' | 'attendance';
    value: string;
    availableDomains: { _id: string; name: string }[];
  } | null>(null);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);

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
        
        const allowed = res.headers.get('X-Allowed-Domains');
        setAllowedDomainIds(allowed ? allowed.split(',') : null);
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

  const handleReview = async (submissionId: string, status: string, targetDomainIds?: string[]) => {
    setBusyId(submissionId);
    try {
      const body: any = { status };
      if (targetDomainIds) body.domainIds = targetDomainIds;
      
      const res = await fetch(`/api/submissions/${submissionId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (statusFilter !== 'ALL' && statusFilter !== status) {
        // It no longer matches this list: drop it and keep the count honest
        setSubmissions((subs) => subs.filter((s) => s._id !== submissionId));
        setTotal((t) => t - 1);
      } else {
        fetchSubmissions();
      }
    } catch (err: any) {
      alert(err.message);
      fetchSubmissions();
    } finally {
      setBusyId(null);
    }
  };

  const handleAttendance = async (submissionId: string, attendance: string, targetDomainIds?: string[]) => {
    setBusyId(submissionId);
    try {
      const body: any = { attendance };
      if (targetDomainIds) body.domainIds = targetDomainIds;

      const res = await fetch(`/api/submissions/${submissionId}/attendance`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (attendanceFilter && attendanceFilter !== attendance) {
        setSubmissions((subs) => subs.filter((s) => s._id !== submissionId));
        setTotal((t) => t - 1);
      } else {
        fetchSubmissions();
      }
    } catch (err: any) {
      alert(err.message);
      fetchSubmissions();
    } finally {
      setBusyId(null);
    }
  };

  const triggerAction = (sub: any, type: 'review' | 'attendance', value: string) => {
    const subDomains = sub.domainIds || [];
    const interactableDomains = allowedDomainIds
      ? subDomains.filter((d: any) => allowedDomainIds.includes(d._id))
      : subDomains;

    if (interactableDomains.length > 1) {
      const { statuses, attendances } = getDomainStatuses(sub);
      const preSelected = interactableDomains
        .filter((d: any) => type === 'review' ? statuses[d._id] === value : attendances[d._id] === value)
        .map((d: any) => d._id);

      setActionModal({ subId: sub._id, type, value, availableDomains: interactableDomains });
      setSelectedDomains(preSelected);
    } else {
      const targetIds = interactableDomains.length > 0 ? interactableDomains.map((d: any) => d._id) : undefined;
      if (type === 'review') handleReview(sub._id, value, targetIds);
      else handleAttendance(sub._id, value, targetIds);
    }
  };

  const confirmAction = () => {
    if (!actionModal) return;
    if (selectedDomains.length === 0) {
      alert('Please select at least one domain.');
      return;
    }
    if (actionModal.type === 'review') {
      handleReview(actionModal.subId, actionModal.value, selectedDomains);
    } else {
      handleAttendance(actionModal.subId, actionModal.value, selectedDomains);
    }
    setActionModal(null);
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const selectClass = 'border border-[#EBEAE4] rounded-lg shadow-sm p-2 bg-white text-stone-700 text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all w-full sm:w-auto';
  const visibleDomains = allowedDomainIds ? domains.filter(d => allowedDomainIds.includes(d._id)) : domains;

  return (
    <div className="p-4 md:p-8 h-full flex flex-col max-w-7xl mx-auto w-full">
      <div className="flex flex-col lg:flex-row gap-4 justify-between lg:items-center mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-800">Review applicants</h1>
          <p className="text-sm text-stone-500 mt-1 md:mt-2">
            {loading ? 'Loading…' : `${total} ${total === 1 ? 'applicant' : 'applicants'} match these filters`}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:gap-3">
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
            {visibleDomains.map((d) => (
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

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 border border-red-100">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center p-12 text-stone-400">Loading submissions…</div>
      ) : submissions.length === 0 ? (
        <div className="bg-white p-8 md:p-12 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] text-center text-stone-500">No applicants match these filters.</div>
      ) : (
        <div className="flex-1 overflow-auto rounded-xl space-y-4 md:space-y-6 scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent pr-1 md:pr-2 pb-4">
          {submissions.map((sub) => (
            <div key={sub._id} className="bg-white p-5 md:p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] hover:shadow-lg transition-all duration-300">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4 md:mb-6 border-b border-[#EBEAE4] pb-4 md:pb-6">
                <div className="w-full sm:w-auto overflow-hidden">
                  <h2 className="text-xl md:text-2xl font-bold text-stone-800 truncate">{sub.applicantSnapshot?.name}</h2>
                  <p className="text-stone-500 mt-1 text-sm md:text-base truncate">
                    {sub.applicantSnapshot?.email} <span className="hidden sm:inline">·</span><span className="sm:hidden"><br/></span> Passout {sub.applicantSnapshot?.passoutYear}
                  </p>
                  {sub.domainIds?.length > 0 && (
                    <p className="text-xs md:text-sm font-medium text-amber-700 bg-amber-50 inline-block px-3 py-1 rounded-full border border-amber-100 mt-3 break-words max-w-full">
                      Teams: {sub.domainIds.map((d: any) => d.name).join(', ')}
                    </p>
                  )}
                </div>
                <div className="text-sm text-stone-500 text-left sm:text-right shrink-0 flex flex-col items-start sm:items-end gap-2 w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#EBEAE4]">
                  <p className="mb-1 md:mb-2 text-xs md:text-sm">Submitted {new Date(sub.submittedAt).toLocaleString('en-IN')}</p>
                  
                  {sub.domainIds && sub.domainIds.length > 0 ? (
                    (() => {
                      const { statuses, attendances } = getDomainStatuses(sub);
                      return sub.domainIds.map((d: any) => (
                         <div key={d._id} className="flex flex-col items-start sm:items-end border border-[#EBEAE4] bg-[#FDFCF7] p-2 md:p-3 rounded-lg w-full mb-2 shadow-sm">
                           <span className="text-xs font-bold text-stone-700 mb-1.5 md:mb-2">{d.name}</span>
                           <div className="flex flex-wrap justify-start sm:justify-end gap-1.5 md:gap-2">
                             <span className={`inline-block px-2 py-1 rounded-full text-[10px] md:text-xs font-semibold ${STATUS_STYLES[statuses[d._id]] ?? ''}`}>
                               {STATUS_LABELS[statuses[d._id]] ?? statuses[d._id]}
                             </span>
                             {statuses[d._id] === 'SHORTLISTED' && (
                               <span className={`inline-block px-2 py-1 rounded-full text-[10px] md:text-xs font-semibold ${ATTENDANCE_STYLES[attendances[d._id] ?? 'NOT_MARKED'].cls}`}>
                                 {ATTENDANCE_STYLES[attendances[d._id] ?? 'NOT_MARKED'].label}
                               </span>
                             )}
                           </div>
                         </div>
                      ));
                    })()
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <span className={`inline-block mt-1 md:mt-2 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[sub.status] ?? ''}`}>
                        {STATUS_LABELS[sub.status] ?? sub.status}
                      </span>
                      {sub.status === 'SHORTLISTED' && (
                        <span className={`block w-fit mt-1 md:mt-2 px-2.5 py-1 rounded-full text-xs font-semibold ${ATTENDANCE_STYLES[sub.attendance ?? 'NOT_MARKED'].cls}`}>
                          {ATTENDANCE_STYLES[sub.attendance ?? 'NOT_MARKED'].label}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 md:space-y-5 mb-6 md:mb-8">
                {sub.fieldSnapshot?.map((field: any) => (
                  <div key={field.id}>
                    <h3 className="text-xs md:text-sm font-semibold text-stone-700 mb-1.5">{field.label}</h3>
                    <p className="text-stone-800 bg-[#F8F7F2] p-3 md:p-4 rounded-xl border border-[#EBEAE4] whitespace-pre-wrap break-words leading-relaxed text-xs md:text-sm overflow-hidden">
                      {!sub.answers?.[field.id] ? (
                        <span className="text-stone-400 italic">No answer provided</span>
                      ) : field.type === 'URL' && /^https?:\/\//i.test(sub.answers[field.id]) ? (
                        <a
                          href={sub.answers[field.id]}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="text-blue-600 underline hover:text-blue-800 break-all"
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

              {sub.history && sub.history.length > 0 && (
                <div className="mb-6 md:mb-8">
                  <h3 className="text-xs md:text-sm font-semibold text-stone-700 mb-2 md:mb-3">History</h3>
                  <div className="space-y-2 md:space-y-2.5">
                    {sub.history.map((log: any) => {
                      const domainNames = log.metadata?.domainIds
                        ?.map((id: string) => domains.find((d) => d._id === id)?.name || 'Unknown Team')
                        .join(', ');
                      let desc = '';
                      if (log.action === 'REVIEW_STATUS_CHANGED') {
                        desc = `Marked as ${STATUS_LABELS[log.metadata.newStatus] || log.metadata.newStatus}`;
                      } else if (log.action === 'ATTENDANCE_MARKED') {
                        desc = `Attendance marked as ${ATTENDANCE_STYLES[log.metadata.attendance]?.label || log.metadata.attendance}`;
                      }
                      return (
                        <div key={log._id} className="text-xs md:text-sm text-stone-600 bg-[#F8F7F2] p-2.5 md:p-3 rounded-lg border border-[#EBEAE4]">
                          <span className="font-medium text-stone-800 block sm:inline">{desc}</span>
                          {domainNames ? ` for ${domainNames}` : ''}
                          <span className="text-stone-400 text-[10px] md:text-xs block sm:inline sm:ml-2 mt-1 sm:mt-0">
                            by {log.actorId?.name || 'Unknown'} on {new Date(log.createdAt).toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {sub.status === 'SHORTLISTED' && (
                <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-2 md:gap-3 pt-4 md:pt-6 mb-4 md:mb-6 border-t border-[#EBEAE4]">
                  <span className="text-xs md:text-sm font-semibold text-stone-700 mr-0 sm:mr-2 uppercase tracking-wider mb-2 sm:mb-0">Interview:</span>
                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    {[
                      { value: 'ATTENDED', label: 'Mark attended', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow' },
                      { value: 'NO_SHOW', label: 'Mark no-show', cls: 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm hover:shadow' },
                      { value: 'NOT_MARKED', label: 'Clear', cls: 'bg-white border border-[#EBEAE4] hover:bg-stone-50 text-stone-700 shadow-sm' },
                    ]
                      .map((a) => (
                        <button
                          key={a.value}
                          type="button"
                          disabled={busyId === sub._id}
                          onClick={() => triggerAction(sub, 'attendance', a.value)}
                          className={`flex-1 sm:flex-none px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-all disabled:opacity-50 text-center ${a.cls}`}
                        >
                          {a.label}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 md:gap-3 pt-4 md:pt-6 border-t border-[#EBEAE4]">
                {[
                  { status: 'SHORTLISTED', label: 'Shortlist', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow' },
                  { status: 'REJECTED', label: 'Reject', cls: 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm hover:shadow' },
                  { status: 'REVIEW_LATER', label: 'Review later', cls: 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm hover:shadow' },
                  { status: 'PENDING', label: 'Move to pending', cls: 'bg-white border border-[#EBEAE4] hover:bg-stone-50 text-stone-700 shadow-sm col-span-2 sm:col-span-1' },
                ]
                  .map((a) => (
                    <button
                      key={a.status}
                      type="button"
                      disabled={busyId === sub._id}
                      onClick={() => triggerAction(sub, 'review', a.status)}
                      className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-all disabled:opacity-50 text-center ${a.cls}`}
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
        <div className="flex flex-col sm:flex-row items-center justify-between pt-4 md:pt-6 text-sm text-stone-600 pb-4 md:pb-8 gap-3 sm:gap-0">
          <span>
            Showing {from}–{to} of {total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 md:px-4 py-2 rounded-lg border border-[#EBEAE4] bg-white disabled:opacity-40 hover:bg-stone-50 transition-colors shadow-sm text-xs md:text-sm"
            >
              Previous
            </button>
            <span className="px-2 md:px-3 py-2 font-medium text-xs md:text-sm">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 md:px-4 py-2 rounded-lg border border-[#EBEAE4] bg-white disabled:opacity-40 hover:bg-stone-50 transition-colors shadow-sm text-xs md:text-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {actionModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center z-50 transition-all p-4">
          <div className="bg-white p-6 md:p-8 rounded-2xl max-w-md w-full shadow-2xl border border-[#EBEAE4]">
            <h2 className="text-xl md:text-2xl font-bold mb-2 text-stone-800">Select Teams</h2>
            <p className="text-stone-500 mb-6 text-sm">Select the teams you want this action to apply to.</p>
            <div className="space-y-2 mb-8 max-h-64 overflow-auto border border-[#EBEAE4] rounded-xl p-3 md:p-4 bg-[#F8F7F2]">
              {actionModal.availableDomains.map(d => (
                <label key={d._id} className="flex items-center gap-3 p-2 md:p-3 hover:bg-white rounded-lg cursor-pointer transition-colors border border-transparent hover:border-[#EBEAE4] hover:shadow-sm">
                  <input
                    type="checkbox"
                    checked={selectedDomains.includes(d._id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedDomains([...selectedDomains, d._id]);
                      else setSelectedDomains(selectedDomains.filter(id => id !== d._id));
                    }}
                    className="h-4 w-4 md:h-5 md:w-5 text-amber-600 rounded border-stone-300 focus:ring-amber-500"
                  />
                  <span className="font-medium text-sm md:text-base text-stone-700">{d.name}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setActionModal(null)}
                className="px-4 md:px-5 py-2 md:py-2.5 border border-[#EBEAE4] rounded-lg hover:bg-stone-50 text-stone-700 font-medium transition-colors text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={confirmAction}
                className="px-4 md:px-5 py-2 md:py-2.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium shadow-sm hover:shadow transition-all text-sm"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
