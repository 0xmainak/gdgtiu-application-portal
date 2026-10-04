'use client';

import { useEffect, useState, useRef } from 'react';
import { Download, FileSpreadsheet, PhoneOff, FileText, ChevronDown, BarChart3, AlertCircle } from 'lucide-react';

type Option = { _id: string; name: string };

export default function ReportsPage() {
  const [applications, setApplications] = useState<{ _id: string; title: string }[]>([]);
  const [domains, setDomains] = useState<Option[]>([]);
  const [applicationId, setApplicationId] = useState('');
  const [domainIds, setDomainIds] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [attendance, setAttendance] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetch('/api/admin/reports/metadata')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setApplications(data.applications || []);
          setDomains(data.domains || []);
        }
      });
  }, []);

  const handleExport = (format: 'csv' | 'xlsx', preset?: { status: string; attendance: string }) => {
    const params = new URLSearchParams({ format });
    const statusValue = preset?.status ?? status;
    const attendanceValue = preset?.attendance ?? attendance;
    if (applicationId) params.set('applicationId', applicationId);
    if (domainIds.length > 0) params.set('domainIds', domainIds.join(','));
    if (statusValue) params.set('status', statusValue);
    if (attendanceValue) params.set('attendance', attendanceValue);
    window.location.href = `/api/admin/reports?${params}`;
  };

  const selectClass = 'w-full border border-[#EBEAE4] rounded-lg px-3.5 py-2.5 bg-[#F8F7F2] text-sm text-stone-700 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:bg-white transition-all shadow-sm';

  const selectedDomainNames = domainIds.length === 0 
    ? 'All teams' 
    : domains.filter(d => domainIds.includes(d._id)).map(d => d.name).join(', ');

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-800">Reports & Analytics</h1>
        <p className="mt-2 text-stone-500">Export submissions and generate insights for your applications.</p>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] max-w-4xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
            <Download size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Export Submissions</h2>
        </div>
        
        <div className="flex items-start gap-3 bg-amber-50 p-4 rounded-xl border border-amber-100 mb-8">
          <AlertCircle size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-stone-600 text-sm leading-relaxed">
            Exports contain one row per applicant with their answers, teams, and review status. 
            <strong> This contains sensitive personal data</strong>, so store and share the exported files carefully.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <label className="text-sm font-semibold text-stone-700 block">
            Application
            <select className={`${selectClass} mt-1.5`} value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>
              <option value="">All applications</option>
              {applications.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.title}
                </option>
              ))}
            </select>
          </label>
          <div className="relative" ref={dropdownRef}>
            <label className="text-sm font-semibold text-stone-700 block mb-1.5">Teams</label>
            <button
              type="button"
              className={`${selectClass} text-left flex justify-between items-center`}
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <span className="truncate pr-2 font-medium">{selectedDomainNames}</span>
              <ChevronDown className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {dropdownOpen && (
              <div className="absolute z-10 w-full mt-2 bg-white border border-[#EBEAE4] rounded-xl shadow-xl max-h-60 overflow-auto p-2 border-t-0">
                <div className="space-y-1">
                  <label className="flex items-center space-x-3 p-2 hover:bg-stone-50 rounded-lg cursor-pointer transition-colors">
                    <input 
                      type="checkbox" 
                      className="rounded border-stone-300 text-amber-600 focus:ring-amber-500 h-4 w-4"
                      checked={domainIds.length === 0}
                      onChange={() => setDomainIds([])}
                    />
                    <span className="text-sm text-stone-700 font-medium">All teams</span>
                  </label>
                  {domains.map((d) => (
                    <label key={d._id} className="flex items-center space-x-3 p-2 hover:bg-stone-50 rounded-lg cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded border-stone-300 text-amber-600 focus:ring-amber-500 h-4 w-4"
                        checked={domainIds.includes(d._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDomainIds([...domainIds, d._id]);
                          } else {
                            setDomainIds(domainIds.filter(id => id !== d._id));
                          }
                        }}
                      />
                      <span className="text-sm text-stone-700 font-medium">{d.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <label className="text-sm font-semibold text-stone-700 block">
            Status
            <select className={`${selectClass} mt-1.5`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="REVIEW_LATER">Review later</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-stone-700 block">
            Interview attendance
            <select className={`${selectClass} mt-1.5`} value={attendance} onChange={(e) => setAttendance(e.target.value)}>
              <option value="">Any</option>
              <option value="NOT_MARKED">Not marked</option>
              <option value="ATTENDED">Attended</option>
              <option value="NO_SHOW">No-show</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-4 pt-4 border-t border-[#EBEAE4]">
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-emerald-700 hover:shadow transition-all font-medium text-sm"
          >
            <FileSpreadsheet size={18} />
            Download Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx', { status: 'SHORTLISTED', attendance: 'NO_SHOW' })}
            className="flex items-center gap-2 bg-orange-500 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-orange-600 hover:shadow transition-all font-medium text-sm"
            title="Shortlisted applicants marked as no-show, with their phone numbers"
          >
            <PhoneOff size={18} />
            Download no-shows to call
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="flex items-center gap-2 bg-white border border-[#EBEAE4] text-stone-700 px-6 py-2.5 rounded-lg hover:bg-stone-50 shadow-sm transition-all font-medium text-sm"
          >
            <FileText size={18} />
            Download CSV
          </button>
        </div>
      </div>
    </div>
  );
}
