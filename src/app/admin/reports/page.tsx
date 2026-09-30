'use client';

import { useEffect, useState } from 'react';

type Option = { _id: string; name: string };

export default function ReportsPage() {
  const [applications, setApplications] = useState<{ _id: string; title: string }[]>([]);
  const [domains, setDomains] = useState<Option[]>([]);
  const [applicationId, setApplicationId] = useState('');
  const [domainId, setDomainId] = useState('');
  const [status, setStatus] = useState('');
  const [attendance, setAttendance] = useState('');

  useEffect(() => {
    fetch('/api/admin/applications')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => Array.isArray(data) && setApplications(data));
    fetch('/api/domains')
      .then((res) => (res.ok ? res.json() : []))
      .then((cats) => Array.isArray(cats) && setDomains(cats.flatMap((c: any) => c.domains)));
  }, []);

  const handleExport = (format: 'csv' | 'xlsx', preset?: { status: string; attendance: string }) => {
    const params = new URLSearchParams({ format });
    const statusValue = preset?.status ?? status;
    const attendanceValue = preset?.attendance ?? attendance;
    if (applicationId) params.set('applicationId', applicationId);
    if (domainId) params.set('domainId', domainId);
    if (statusValue) params.set('status', statusValue);
    if (attendanceValue) params.set('attendance', attendanceValue);
    window.location.href = `/api/admin/reports?${params}`;
  };

  const selectClass = 'w-full border border-gray-300 rounded px-3 py-2 bg-white text-sm';

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Reports</h1>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 max-w-3xl">
        <h2 className="text-lg font-semibold mb-2">Export submissions</h2>
        <p className="text-gray-600 mb-6 text-sm">
          One row per applicant with their answers, teams and review status. This contains personal data, so store and
          share it carefully.
        </p>

        <div className="grid gap-4 sm:grid-cols-4 mb-6">
          <label className="text-sm font-medium text-gray-700">
            Application
            <select className={`${selectClass} mt-1`} value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>
              <option value="">All applications</option>
              {applications.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Team
            <select className={`${selectClass} mt-1`} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
              <option value="">All teams</option>
              {domains.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Status
            <select className={`${selectClass} mt-1`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="REVIEW_LATER">Review later</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Interview attendance
            <select className={`${selectClass} mt-1`} value={attendance} onChange={(e) => setAttendance(e.target.value)}>
              <option value="">Any</option>
              <option value="NOT_MARKED">Not marked</option>
              <option value="ATTENDED">Attended</option>
              <option value="NO_SHOW">No-show</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700"
          >
            Download Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx', { status: 'SHORTLISTED', attendance: 'NO_SHOW' })}
            className="bg-orange-500 text-white px-6 py-2 rounded shadow hover:bg-orange-600"
            title="Shortlisted applicants marked as no-show, with their phone numbers"
          >
            Download no-shows to call
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="bg-white border border-gray-300 text-gray-800 px-6 py-2 rounded hover:bg-gray-50"
          >
            Download CSV
          </button>
        </div>
      </div>
    </div>
  );
}
