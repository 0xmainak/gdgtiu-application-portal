'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { ApplicationField, ApplicationFieldType, AutofillSource } from '@/types';

export default function NewApplicationPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [fields, setFields] = useState<ApplicationField[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/domain-categories')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setCategories(data);
      });
  }, []);

  const addField = () => {
    setFields([
      ...fields,
      {
        id: `field_${Date.now()}`,
        key: '',
        label: '',
        type: 'STRING',
        required: true,
        requiredType: 'ALL',
        requiredCategoryIds: [],
        order: fields.length,
        autofill: 'NONE'
      }
    ]);
  };

  const removeField = (id: string) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const updateField = (id: string, updates: Partial<ApplicationField>) => {
    setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          domainIds: [], // Passing empty array since we don't map specific domains anymore
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          fields
        })
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      router.push('/admin/applications');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Create Application</h1>
      
      {error && <div className="bg-red-50 text-red-500 p-4 rounded mb-6">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-4">
          <h2 className="text-lg font-semibold border-b pb-2">Application Details</h2>
          
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Title</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border text-gray-900 bg-white" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border text-gray-900 bg-white" rows={3}></textarea>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Start Time</label>
              <input type="datetime-local" required value={startAt} onChange={e => setStartAt(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border text-gray-900 bg-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">End Time</label>
              <input type="datetime-local" required value={endAt} onChange={e => setEndAt(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border text-gray-900 bg-white" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-4">
          <div className="flex justify-between items-center border-b pb-2">
            <h2 className="text-lg font-semibold">Form Fields</h2>
            <button type="button" onClick={addField} className="flex items-center text-sm bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">
              <Plus size={16} className="mr-1" /> Add Field
            </button>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className="p-4 border border-gray-200 rounded-md relative bg-gray-50">
              <button type="button" onClick={() => removeField(field.id)} className="absolute top-4 right-4 text-red-500 hover:text-red-700">
                <Trash2 size={18} />
              </button>
              
              <div className="grid grid-cols-2 gap-4 mr-8">
                <div>
                  <label className="block text-xs font-medium text-gray-700">Label</label>
                  <input type="text" required value={field.label} onChange={e => updateField(field.id, { label: e.target.value })} placeholder="e.g. Full Name" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Key</label>
                  <input type="text" required value={field.key} onChange={e => updateField(field.id, { key: e.target.value })} placeholder="e.g. full_name" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Datatype</label>
                  <select value={field.type} onChange={e => updateField(field.id, { type: e.target.value as ApplicationFieldType })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white">
                    <option value="STRING">String</option>
                    <option value="INTEGER">Integer</option>
                    <option value="PHONE">Phone Number</option>
                    <option value="EMAIL">Email</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Autofill Source</label>
                  <select value={field.autofill} onChange={e => updateField(field.id, { autofill: e.target.value as AutofillSource })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white">
                    <option value="NONE">None</option>
                    <option value="NAME">User Name (Requires String)</option>
                    <option value="EMAIL">User Email (Requires Email)</option>
                    <option value="PASSOUT_YEAR">Passout Year (Requires Integer)</option>
                  </select>
                </div>
                <div className="col-span-2 flex flex-col gap-2">
                  <label className="block text-xs font-medium text-gray-700">Requirement Type</label>
                  <select value={field.requiredType} onChange={e => updateField(field.id, { requiredType: e.target.value as any })} className="mt-1 block w-full sm:w-1/2 rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white">
                    <option value="ALL">Required for everyone</option>
                    <option value="CATEGORY">Required for specific domain category</option>
                    <option value="OPTIONAL">Optional</option>
                  </select>

                  {field.requiredType === 'CATEGORY' && (
                    <div className="mt-2 p-3 bg-white border rounded">
                      <label className="block text-xs font-medium text-gray-700 mb-2">Select Categories:</label>
                      <div className="space-y-2">
                        {categories.map(c => (
                          <div key={c._id} className="flex items-center">
                            <input 
                              type="checkbox" 
                              id={`cat_${field.id}_${c._id}`}
                              checked={field.requiredCategoryIds?.includes(c._id)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const current = field.requiredCategoryIds || [];
                                const updated = checked ? [...current, c._id] : current.filter(id => id !== c._id);
                                updateField(field.id, { requiredCategoryIds: updated });
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
                            />
                            <label htmlFor={`cat_${field.id}_${c._id}`} className="ml-2 block text-sm text-gray-900">{c.name}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {fields.length === 0 && (
            <p className="text-gray-500 text-center py-4 text-sm">No fields added yet. Add a field to get started.</p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Saving...' : 'Publish Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
