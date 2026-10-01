'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AdminApplicationsPage() {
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
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Applications</h1>
        <Link 
          href="/admin/applications/new"
          className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700"
        >
          + New Application
        </Link>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md border border-gray-200">
          <ul className="divide-y divide-gray-200">
            {apps.map((app) => (
              <li key={app._id}>
                <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-blue-600 truncate">{app.title}</h3>
                    <p className="mt-1 flex items-center text-sm text-gray-500">
                      Domains:{' '}
                      {app.domainIds?.length
                        ? app.domainIds.map((d: any) => d?.name).filter(Boolean).join(', ')
                        : 'All teams'}{' '}
                      | Status: {app.status}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Ends: {new Date(app.endAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleTogglePublish(app._id, app.status)}
                      className={`px-3 py-1 rounded text-sm text-white ${app.status === 'PUBLISHED' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-600 hover:bg-green-700'}`}
                    >
                      {app.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </button>
                    <Link 
                      href={`/applications/${app._id}`}
                      target="_blank"
                      className="text-gray-600 hover:text-blue-600 border border-gray-300 px-3 py-1 rounded text-sm"
                    >
                      View Form
                    </Link>
                    <Link 
                      href={`/admin/applications/${app._id}/review`}
                      className="text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm"
                    >
                      Review
                    </Link>
                    <Link 
                      href={`/admin/applications/${app._id}/edit`}
                      className="text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1 rounded text-sm"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(app._id)}
                      className="text-white bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {apps.length === 0 && (
            <div className="p-4 text-gray-500 text-center">No applications found.</div>
          )}
        </div>
      )}
    </div>
  );
}
