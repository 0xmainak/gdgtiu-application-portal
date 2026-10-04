'use client';

import { useEffect, useState } from 'react';
import { History, Clock, Activity, FileJson, ChevronLeft, ChevronRight, User } from 'lucide-react';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async (p: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/audit-logs?page=${p}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotalPages(data.pages);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(page);
  }, [page]);

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-800">System Audit Logs</h1>
        <p className="mt-2 text-stone-500">Track and review all administrative actions and system events.</p>
      </div>
      
      {loading && logs.length === 0 ? (
        <div className="flex items-center justify-center h-[50vh] text-stone-400">
          <Clock className="animate-spin mr-2" size={24} />
          <span>Loading audit logs...</span>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#EBEAE4]">
              <thead className="bg-[#F8F7F2]">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5"><Clock size={14} /> Date & Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-stone-500 uppercase tracking-wider"><div className="flex items-center gap-1.5"><User size={14} /> Actor</div></th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-stone-500 uppercase tracking-wider"><div className="flex items-center gap-1.5"><Activity size={14} /> Action</div></th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-stone-500 uppercase tracking-wider"><div className="flex items-center gap-1.5"><History size={14} /> Entity</div></th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-stone-500 uppercase tracking-wider"><div className="flex items-center gap-1.5"><FileJson size={14} /> Details</div></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[#EBEAE4]">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-stone-500 font-medium">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-stone-800">
                      {log.actorId ? (
                        <div>
                          <div className="font-semibold">{log.actorId.name || 'Unknown'}</div>
                          <div className="text-xs text-stone-500 mt-0.5">{log.actorId.email}</div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-100 text-stone-600 text-xs font-medium border border-stone-200">
                          System
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm font-semibold text-stone-800">
                      <span className="inline-block px-3 py-1 rounded-lg bg-[#F8F7F2] border border-[#EBEAE4]">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-stone-600">
                      <span className="font-medium">{log.entityType}</span> <br/>
                      <span className="text-xs text-stone-400 font-mono mt-1 inline-block">{log.entityId}</span>
                    </td>
                    <td className="px-6 py-5 text-sm text-stone-500 max-w-xs">
                      <div className="truncate font-mono text-xs bg-[#F8F7F2] p-2 rounded border border-[#EBEAE4]" title={JSON.stringify(log.metadata)}>
                        {log.metadata ? JSON.stringify(log.metadata) : '—'}
                      </div>
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-stone-500">
                      <History size={32} className="mx-auto mb-3 text-stone-300" />
                      <p>No audit logs found.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-white border-t border-[#EBEAE4] flex items-center justify-between">
              <button 
                disabled={page <= 1} 
                onClick={() => setPage(p => p - 1)}
                className="flex items-center gap-1 px-4 py-2 border border-[#EBEAE4] rounded-lg text-sm font-medium text-stone-700 bg-white hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <span className="text-sm font-medium text-stone-500 bg-[#F8F7F2] px-4 py-1.5 rounded-full border border-[#EBEAE4]">
                Page {page} of {totalPages}
              </span>
              <button 
                disabled={page >= totalPages} 
                onClick={() => setPage(p => p + 1)}
                className="flex items-center gap-1 px-4 py-2 border border-[#EBEAE4] rounded-lg text-sm font-medium text-stone-700 bg-white hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
