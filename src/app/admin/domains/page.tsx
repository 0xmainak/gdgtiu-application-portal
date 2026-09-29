'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function DomainsPage() {
  const [domains, setDomains] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState('');
  const [error, setError] = useState('');

  const [categories, setCategories] = useState<any[]>([]);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  const fetchDomainsAndCategories = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/admin/domains').then(res => res.json()),
      fetch('/api/admin/domain-categories').then(res => res.json())
    ])
      .then(([domainsData, categoriesData]) => {
        if (Array.isArray(domainsData)) setDomains(domainsData);
        if (Array.isArray(categoriesData)) setCategories(categoriesData);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDomainsAndCategories();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/domain-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName })
      });
      if (!res.ok) throw new Error(await res.text());
      setNewCategoryName('');
      fetchDomainsAndCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to create category');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDomain, categoryId: newCategoryId })
      });
      if (!res.ok) throw new Error(await res.text());
      setNewDomain('');
      setNewCategoryId('');
      fetchDomainsAndCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to create domain');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/domain-categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      fetchDomainsAndCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to delete category');
    }
  };

  const handleDeleteDomain = async (id: string) => {
    if (!confirm('Are you sure you want to delete this domain?')) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/domains/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      fetchDomainsAndCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to delete domain');
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Domains Management</h1>
      {error && <div className="bg-red-50 text-red-500 p-4 rounded mb-6">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Create New Category</h2>
          <form onSubmit={handleCreateCategory} className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700">Category Name</label>
              <input 
                type="text" 
                required 
                value={newCategoryName} 
                onChange={e => setNewCategoryName(e.target.value)} 
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border" 
                placeholder="e.g. Tech, Non-Tech"
              />
            </div>
            <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700">
              Create
            </button>
          </form>

          {categories.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Existing Categories</h3>
              <ul className="divide-y divide-gray-100 border rounded-md">
                {categories.map(c => (
                  <li key={c._id} className="flex justify-between items-center p-3 text-sm">
                    <span>{c.name}</span>
                    <button onClick={() => handleDeleteCategory(c._id)} className="text-red-500 hover:text-red-700 text-xs font-medium">
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Create New Domain</h2>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div>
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
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <select required value={newCategoryId} onChange={e => setNewCategoryId(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm">
                <option value="">Select a Category</option>
                {categories.map(c => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 self-end mt-2">
              Create Domain
            </button>
          </form>
        </div>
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
                  <div className="flex gap-4 items-center">
                    <Link href={`/admin/domains/${domain._id}`} className="text-blue-600 hover:text-blue-900 text-sm font-medium">
                      Manage
                    </Link>
                    <button onClick={() => handleDeleteDomain(domain._id)} className="text-red-600 hover:text-red-900 text-sm font-medium">
                      Delete
                    </button>
                  </div>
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
