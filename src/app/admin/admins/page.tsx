'use client';

import { useEffect, useState } from 'react';
import { UserCog, ShieldPlus, UserX, Clock, Users } from 'lucide-react';

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');

  const fetchAdmins = async () => {
    try {
      const res = await fetch('/api/admin/admins');
      if (res.ok) {
        setAdmins(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      setEmail('');
      fetchAdmins();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemove = async (id: string) => {
    if (!confirm('Are you sure you want to remove admin access for this user?')) return;
    try {
      await fetch(`/api/admin/admins/${id}`, { method: 'DELETE' });
      fetchAdmins();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[50vh] text-stone-400 p-10 max-w-5xl mx-auto">
      <Clock className="animate-spin mr-2" size={24} />
      <span>Loading admins...</span>
    </div>
  );

  return (
    <div className="p-10 max-w-5xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-800">Manage Admins</h1>
        <p className="mt-2 text-stone-500">Add or remove superadmin privileges across the system.</p>
      </div>
      
      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] mb-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
            <ShieldPlus size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Add Admin</h2>
        </div>
        <form onSubmit={handleAdd} className="flex gap-4 items-end bg-[#F8F7F2] p-5 rounded-xl border border-[#EBEAE4]">
          <div className="flex-1">
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Email Address</label>
            <input 
              type="email" 
              required 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-800 bg-white" 
              placeholder="admin@gdgtiu.tech"
            />
          </div>
          <button type="submit" className="bg-stone-800 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-stone-900 transition-all font-medium text-sm flex items-center gap-2">
            <ShieldPlus size={18} />
            Grant Access
          </button>
        </form>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
            <UserCog size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Admin Accounts</h2>
        </div>
        <ul className="divide-y divide-[#EBEAE4] border border-[#EBEAE4] rounded-xl overflow-hidden shadow-sm">
          {admins.map((admin) => (
            <li key={admin._id} className="p-5 flex justify-between items-center hover:bg-stone-50/50 transition-colors group">
              <div>
                <p className="font-semibold text-stone-800 text-lg">{admin.name || 'Pending Onboarding'}</p>
                <p className="text-sm text-stone-500 mt-0.5">{admin.email}</p>
              </div>
              <button 
                onClick={() => handleRemove(admin._id)} 
                className="flex items-center justify-center p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-200"
                title="Revoke Admin Access"
              >
                <UserX size={18} />
              </button>
            </li>
          ))}
          {admins.length === 0 && (
            <li className="p-10 text-stone-500 text-center flex flex-col items-center">
              <Users size={32} className="text-stone-300 mb-3" />
              <p>No admins found.</p>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
