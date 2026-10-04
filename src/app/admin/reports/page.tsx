'use client';

import { useEffect, useState, useRef } from 'react';
import { Download, FileSpreadsheet, PhoneOff, FileText, ChevronDown, BarChart3, AlertCircle, MessageCircle, Copy, X } from 'lucide-react';

const WhatsappIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="text-white"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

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

  const [whatsappText, setWhatsappText] = useState<string | null>(null);
  const [whatsappLoading, setWhatsappLoading] = useState(false);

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

  const handleWhatsappExport = async () => {
    setWhatsappLoading(true);
    try {
      const params = new URLSearchParams({ format: 'whatsapp' });
      if (applicationId) params.set('applicationId', applicationId);
      if (domainIds.length > 0) params.set('domainIds', domainIds.join(','));
      if (status) params.set('status', status);
      if (attendance) params.set('attendance', attendance);
      
      const res = await fetch(`/api/admin/reports?${params}`);
      if (!res.ok) throw new Error('Failed to generate message');
      const data = await res.json();
      setWhatsappText(data.text || 'No shortlisted candidates found.');
    } catch (err) {
      alert('Failed to generate WhatsApp message.');
    } finally {
      setWhatsappLoading(false);
    }
  };

  const downloadTextFile = () => {
    if (!whatsappText) return;
    const element = document.createElement("a");
    const file = new Blob([whatsappText], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `shortlisted-candidates-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(element); // Required for this to work in FireFox
    element.click();
  };

  const copyToClipboard = () => {
    if (!whatsappText) return;
    navigator.clipboard.writeText(whatsappText);
    alert('Copied to clipboard!');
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
          <button
            type="button"
            onClick={handleWhatsappExport}
            disabled={whatsappLoading}
            className="flex items-center gap-2 bg-[#25D366] text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-[#128C7E] disabled:opacity-70 transition-all font-medium text-sm"
          >
            <WhatsappIcon />
            {whatsappLoading ? 'Generating...' : 'WhatsApp Message'}
          </button>
        </div>
      </div>

      {whatsappText !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-[#EBEAE4]">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#25D366]/10 rounded-xl text-[#25D366]">
                  <WhatsappIcon />
                </div>
                <h3 className="text-xl font-bold text-stone-800">WhatsApp Broadcast Message</h3>
              </div>
              <button onClick={() => setWhatsappText(null)} className="text-stone-400 hover:text-stone-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 overflow-auto flex-1">
              <textarea 
                readOnly 
                className="w-full h-64 p-4 border border-[#EBEAE4] rounded-xl bg-stone-50 text-stone-700 text-sm font-mono focus:outline-none resize-none"
                value={whatsappText}
              />
            </div>
            
            <div className="flex justify-end gap-3 p-6 border-t border-[#EBEAE4] bg-stone-50/50">
              <button 
                onClick={copyToClipboard}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#EBEAE4] bg-white text-stone-700 font-medium hover:bg-stone-50 transition-colors text-sm shadow-sm"
              >
                <Copy size={18} />
                Copy text
              </button>
              <button 
                onClick={downloadTextFile}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-stone-800 text-white font-medium hover:bg-stone-900 transition-colors text-sm shadow-sm"
              >
                <Download size={18} />
                Download .txt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
