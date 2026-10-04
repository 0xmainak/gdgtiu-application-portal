'use client';

import { useEffect, useState } from 'react';
import { UserCog, ShieldPlus, UserX, Clock, Users, UserPlus } from 'lucide-react';

export default function ReportAdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/report-admins');
      if (res.ok) {
        setAdmins(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/report-admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setEmail('');
      fetchAdmins();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRemove = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this user from Report Admins?')) return;
    try {
      await fetch(`/api/admin/report-admins?userId=${userId}`, { method: 'DELETE' });
      fetchAdmins();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-10 max-w-5xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-800">Manage Report Admins</h1>
        <p className="mt-2 text-stone-500">Grant users access to view reports and analytical data.</p>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] mb-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
            <UserPlus size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Add Report Admin</h2>
        </div>
        
        {error && <div className="text-red-600 mb-6 bg-red-50 p-4 rounded-lg border border-red-100 shadow-sm">{error}</div>}
        
        <form onSubmit={handleAdd} className="flex gap-4 items-end bg-[#F8F7F2] p-5 rounded-xl border border-[#EBEAE4]">
          <div className="flex-1">
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-800 bg-white"
              placeholder="user@gdgtiu.tech"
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
          <h2 className="text-xl font-bold text-stone-800">Current Report Admins</h2>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center p-12 text-stone-400">
            <Clock className="animate-spin mr-2" size={24} />
            <span>Loading report admins...</span>
          </div>
        ) : (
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
                  title="Revoke Report Admin Access"
                >
                  <UserX size={18} />
                </button>
              </li>
            ))}
            {admins.length === 0 && (
              <li className="p-10 text-stone-500 text-center flex flex-col items-center">
                <Users size={32} className="text-stone-300 mb-3" />
                <p>No report admins found.</p>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
