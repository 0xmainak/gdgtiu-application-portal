'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Edit3, Users, UserPlus, UserX, Clock, ShieldCheck } from 'lucide-react';

export default function DomainDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const domainId = unwrappedParams.id;
  
  const [domain, setDomain] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [editName, setEditName] = useState('');
  
  const [newMemberEmail, setNewMemberEmail] = useState('');
  
  const router = useRouter();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [domRes, memRes] = await Promise.all([
        fetch(`/api/admin/domains/${domainId}`),
        fetch(`/api/admin/domains/${domainId}/members`)
      ]);
      
      if (domRes.ok) {
        const dom = await domRes.json();
        if (dom) {
          setDomain(dom);
          setEditName(dom.name || '');
        }
      }
      
      if (memRes.ok) {
        setMembers(await memRes.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [domainId]);

  const handleUpdateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`/api/admin/domains/${domainId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName })
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`/api/admin/domains/${domainId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newMemberEmail })
      });
      setNewMemberEmail('');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;
    try {
      await fetch(`/api/admin/domains/${domainId}/members?userId=${userId}`, {
        method: 'DELETE'
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-screen text-stone-400 p-10 max-w-5xl mx-auto">
      <Clock className="animate-spin mr-2" size={24} />
      <span>Loading domain details...</span>
    </div>
  );
  if (!domain) return <div className="p-10 max-w-5xl mx-auto text-stone-500 flex items-center justify-center">Domain not found</div>;

  return (
    <div className="p-10 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-10">
        <button 
          onClick={() => router.push('/admin/domains')} 
          className="p-2 rounded-full text-stone-500 hover:text-stone-800 hover:bg-stone-200/50 transition-colors border border-transparent hover:border-stone-200"
          title="Back to Domains"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-800">Manage: {domain.name}</h1>
          <p className="mt-1 text-sm text-stone-500 font-medium">Domain details and member access</p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] mb-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 border border-amber-100">
            <Edit3 size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Edit Domain Name</h2>
        </div>
        <form onSubmit={handleUpdateDomain} className="flex gap-4 items-end">
          <div className="flex-1">
            <input 
              type="text" 
              required 
              value={editName} 
              onChange={e => setEditName(e.target.value)} 
              className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-amber-500 focus:ring-amber-500/20 p-2.5 border outline-none transition-all text-stone-800" 
            />
          </div>
          <button type="submit" className="bg-stone-800 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-stone-900 transition-all font-medium text-sm">
            Save Changes
          </button>
        </form>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4]">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
            <Users size={20} />
          </div>
          <h2 className="text-xl font-bold text-stone-800">Team Members</h2>
        </div>
        
        <form onSubmit={handleAddMember} className="flex gap-4 items-end mb-8 bg-[#F8F7F2] p-5 rounded-xl border border-[#EBEAE4]">
          <div className="flex-1">
            <label className="block text-sm font-medium text-stone-700 mb-1.5 flex items-center gap-2">
              <UserPlus size={16} />
              Add Member Email
            </label>
            <input 
              type="email" 
              required 
              value={newMemberEmail} 
              onChange={e => setNewMemberEmail(e.target.value)} 
              className="block w-full rounded-lg border-[#EBEAE4] shadow-sm focus:border-blue-500 focus:ring-blue-500/20 p-2.5 border outline-none transition-all text-stone-800" 
              placeholder="member@gdgtiu.tech"
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg shadow-sm hover:bg-blue-700 transition-all font-medium text-sm flex items-center gap-2">
            Add Member
          </button>
        </form>

        <ul className="divide-y divide-[#EBEAE4] border border-[#EBEAE4] rounded-xl overflow-hidden shadow-sm">
          {members.map((member) => (
            <li key={member._id} className="p-5 flex justify-between items-center hover:bg-stone-50/50 transition-colors group">
              <div>
                <p className="font-semibold text-stone-800 text-lg">{member.userId?.name || 'Pending Onboarding'}</p>
                <p className="text-sm text-stone-500 mt-0.5">{member.userId?.email}</p>
              </div>
              <div className="flex items-center gap-4">
                {member.userId?.reportAdmin && (
                  <span className="bg-purple-50 text-purple-700 border border-purple-200 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
                    <ShieldCheck size={14} />
                    Report Admin
                  </span>
                )}
                <button 
                  onClick={() => handleRemoveMember(member.userId?._id)} 
                  className="flex items-center justify-center p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-200"
                  title="Remove Member"
                >
                  <UserX size={18} />
                </button>
              </div>
            </li>
          ))}
          {members.length === 0 && (
            <li className="p-10 text-stone-500 text-center flex flex-col items-center">
              <Users size={32} className="text-stone-300 mb-3" />
              <p>No members found in this team.</p>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
