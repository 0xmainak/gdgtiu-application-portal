'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Eye, CheckSquare, Edit, Trash2, Calendar, LayoutGrid, CheckCircle2, Globe, Clock } from 'lucide-react';

export default function ClientApplicationsPage({ isAdmin }: { isAdmin: boolean }) {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApps = () => {
    setLoading(true);
    fetch('/api/admin/applications')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setApps(data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this application? Note: You cannot delete applications that already have submissions.')) return;
    try {
      const res = await fetch(`/api/admin/applications/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      fetchApps();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleTogglePublish = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const res = await fetch(`/api/admin/applications/${id}`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error(await res.text());
      fetchApps();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-800">Applications</h1>
          <p className="mt-2 text-stone-500">Manage recruitment forms and view submissions.</p>
        </div>
        {isAdmin && (
          <Link 
            href="/admin/applications/new"
            className="flex items-center gap-2 bg-amber-600 text-white px-5 py-2.5 rounded-lg shadow-sm hover:bg-amber-700 hover:shadow transition-all font-medium text-sm"
          >
            <Plus size={18} />
            New Application
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12 text-stone-400">
          <Clock className="animate-spin mr-2" size={24} />
          <span>Loading applications...</span>
        </div>
      ) : (
        <div className="bg-white shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] overflow-hidden rounded-2xl border border-[#EBEAE4]">
          <ul className="divide-y divide-[#EBEAE4]">
            {apps.map((app) => (
              <li key={app._id} className="hover:bg-stone-50/50 transition-colors">
                <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-stone-800">{app.title}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-stone-500">
                      <div className="flex items-center gap-1.5">
                        <Globe size={15} className="text-stone-400" />
                        {app.domainIds?.length
                          ? app.domainIds.map((d: any) => d?.name).filter(Boolean).join(', ')
                          : 'All teams'}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={15} className="text-stone-400" />
                        Ends {new Date(app.endAt).toLocaleDateString()}
                      </div>
                      <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 ${app.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-600 border border-stone-200'}`}>
                        {app.status === 'PUBLISHED' && <CheckCircle2 size={12} />}
                        {app.status}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && (
                      <button
                        onClick={() => handleTogglePublish(app._id, app.status)}
                        className={`flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          app.status === 'PUBLISHED' 
                            ? 'text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200' 
                            : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        {app.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    <Link 
                      href={`/applications/${app._id}`}
                      target="_blank"
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-stone-600 bg-stone-50 hover:bg-stone-100 hover:text-stone-900 border border-[#EBEAE4] transition-all"
                    >
                      <Eye size={16} />
                      View Form
                    </Link>
                    <Link 
                      href={`/admin/applications/${app._id}/review`}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all"
                    >
                      <CheckSquare size={16} />
                      Review
                    </Link>
                    {isAdmin && (
                      <>
                        <Link 
                          href={`/admin/applications/${app._id}/edit`}
                          className="flex items-center justify-center p-2 rounded-lg text-stone-500 hover:text-amber-700 hover:bg-amber-50 transition-all border border-transparent hover:border-amber-200"
                          title="Edit"
                        >
                          <Edit size={18} />
                        </Link>
                        <button
                          onClick={() => handleDelete(app._id)}
                          className="flex items-center justify-center p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-200"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {apps.length === 0 && (
            <div className="p-12 text-stone-500 text-center flex flex-col items-center">
              <LayoutGrid size={48} className="text-stone-200 mb-4" />
              <p>No applications found. Create one to get started.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
