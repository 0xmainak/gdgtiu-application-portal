'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings, Trash2, FolderPlus, Plus, Grid, LayoutGrid, Clock } from 'lucide-react';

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
    <div className="p-10 max-w-7xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-800">Teams & Domains Management</h1>
        <p className="mt-2 text-stone-500">Configure team categories and domains for your applications.</p>
      </div>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-8 border border-red-100 shadow-sm">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
              <FolderPlus size={20} />
            </div>
            <h2 className="text-xl font-bold text-stone-800">Create Category</h2>
          </div>
          
          <form onSubmit={handleCreateCategory} className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Category Name</label>
              <input 
                type="text" 
                required 
                value={newCategoryName} 
                onChange={e => setNewCategoryName(e.target.value)} 
                className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-800" 
                placeholder="e.g. Tech, Non-Tech"
              />
            </div>
            <button type="submit" className="bg-stone-800 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-stone-900 transition-all font-medium text-sm">
              Create
            </button>
          </form>

          {categories.length > 0 && (
            <div className="mt-8">
              <h3 className="text-sm font-semibold text-stone-700 mb-3 flex items-center gap-2">
                <LayoutGrid size={16} className="text-stone-400" />
                Existing Categories
              </h3>
              <ul className="divide-y divide-[#EBEAE4] border border-[#EBEAE4] rounded-xl bg-stone-50/50">
                {categories.map(c => (
                  <li key={c._id} className="flex justify-between items-center p-3.5 hover:bg-white transition-colors group">
                    <span className="text-sm font-medium text-stone-700">{c.name}</span>
                    <button 
                      onClick={() => handleDeleteCategory(c._id)} 
                      className="text-stone-400 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                      title="Delete Category"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
              <Plus size={20} />
            </div>
            <h2 className="text-xl font-bold text-stone-800">Create Team Domain</h2>
          </div>
          
          <form onSubmit={handleCreate} className="flex flex-col gap-5">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Team Name</label>
              <input 
                type="text" 
                required 
                value={newDomain} 
                onChange={e => setNewDomain(e.target.value)} 
                className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-800" 
                placeholder="e.g. Web Development"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Parent Category</label>
              <select 
                required 
                value={newCategoryId} 
                onChange={e => setNewCategoryId(e.target.value)} 
                className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-700 text-sm bg-white"
              >
                <option value="">Select a Category</option>
                {categories.map(c => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="bg-amber-600 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-amber-700 transition-all font-medium text-sm self-end mt-2">
              Create Domain
            </button>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12 text-stone-400">
          <Clock className="animate-spin mr-2" size={24} />
          <span>Loading domains...</span>
        </div>
      ) : (
        <div className="bg-white shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] overflow-hidden rounded-2xl border border-[#EBEAE4]">
          <ul className="divide-y divide-[#EBEAE4]">
            {domains.map((domain) => (
              <li key={domain._id} className="hover:bg-stone-50/50 transition-colors">
                <div className="px-6 py-5 flex justify-between items-center group">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-[#FDFCF7] border border-[#EBEAE4] rounded-lg text-stone-400">
                      <Grid size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-stone-800">{domain.name}</h3>
                      <p className="text-sm text-stone-500 mt-0.5">slug: {domain.slug}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Link 
                      href={`/admin/domains/${domain._id}`} 
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all"
                    >
                      <Settings size={16} />
                      Manage
                    </Link>
                    <button 
                      onClick={() => handleDeleteDomain(domain._id)} 
                      className="flex items-center justify-center p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-200 ml-1"
                      title="Delete Domain"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {domains.length === 0 && (
            <div className="p-12 text-stone-500 text-center flex flex-col items-center">
              <Grid size={48} className="text-stone-200 mb-4" />
              <p>No domains found. Create one above.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
