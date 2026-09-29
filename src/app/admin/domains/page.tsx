'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function DomainsPage() {
  const [domains, setDomains] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState('');
  const [error, setError] = useState('');

  const fetchDomains = () => {
    setLoading(true);
    fetch('/api/admin/domains')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setDomains(data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDomains();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDomain })
      });
      if (!res.ok) throw new Error(await res.text());
      setNewDomain('');
      fetchDomains();
    } catch (err: any) {
      setError(err.message || 'Failed to create domain');
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Domains Management</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
        <h2 className="text-lg font-semibold mb-4">Create New Domain</h2>
        <form onSubmit={handleCreate} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700">Domain Name</label>
            <input 
              type="text" 
              required 
              value={newDomain} 
              onChange={e => setNewDomain(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border" 
              placeholder="e.g. Web Development"
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700">
            Create
          </button>
        </form>
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md border border-gray-200">
          <ul className="divide-y divide-gray-200">
            {domains.map((domain) => (
              <li key={domain._id}>
                <div className="px-4 py-4 sm:px-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">{domain.name}</h3>
                    <p className="text-sm text-gray-500">{domain.slug}</p>
                  </div>
                  <Link href={`/admin/domains/${domain._id}`} className="text-blue-600 hover:text-blue-900 text-sm font-medium">
                    Manage Domain & Members
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {domains.length === 0 && (
            <div className="p-4 text-gray-500 text-center">No domains found.</div>
          )}
        </div>
      )}
    </div>
  );
}
