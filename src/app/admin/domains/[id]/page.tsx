'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';

export default function DomainDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const domainId = unwrappedParams.id;
  
  const [domain, setDomain] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [editName, setEditName] = useState('');
  
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberIsLead, setNewMemberIsLead] = useState(false);
  const [newMemberIsReportAdmin, setNewMemberIsReportAdmin] = useState(false);
  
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
        body: JSON.stringify({ email: newMemberEmail, isLead: newMemberIsLead, isReportAdmin: newMemberIsReportAdmin })
      });
      setNewMemberEmail('');
      setNewMemberIsLead(false);
      setNewMemberIsReportAdmin(false);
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

  if (loading) return <div className="p-8">Loading...</div>;
  if (!domain) return <div className="p-8">Domain not found</div>;

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => router.push('/admin/domains')} className="text-gray-500 hover:text-gray-900">
          &larr; Back
        </button>
        <h1 className="text-2xl font-bold">Manage Domain: {domain.name}</h1>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
        <h2 className="text-lg font-semibold mb-4">Edit Domain Name</h2>
        <form onSubmit={handleUpdateDomain} className="flex gap-4 items-end">
          <div className="flex-1">
            <input 
              type="text" 
              required 
              value={editName} 
              onChange={e => setEditName(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border" 
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700">
            Save
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Members</h2>
        
        <form onSubmit={handleAddMember} className="flex gap-4 items-end mb-6 bg-gray-50 p-4 rounded border border-gray-200">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700">Email Address</label>
            <input 
              type="email" 
              required 
              value={newMemberEmail} 
              onChange={e => setNewMemberEmail(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border" 
              placeholder="member@gdgtiu.tech"
            />
          </div>
          <div className="flex items-center pb-2">
            <input 
              id="isLead" 
              type="checkbox" 
              checked={newMemberIsLead}
              onChange={e => setNewMemberIsLead(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label htmlFor="isLead" className="ml-2 block text-sm text-gray-900 mr-4">
              Is Lead?
            </label>

            <input 
              id="isReportAdmin" 
              type="checkbox" 
              checked={newMemberIsReportAdmin}
              onChange={e => setNewMemberIsReportAdmin(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label htmlFor="isReportAdmin" className="ml-2 block text-sm text-gray-900">
              Report Admin?
            </label>
          </div>
          <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded shadow hover:bg-green-700">
            Add Member
          </button>
        </form>

        <ul className="divide-y divide-gray-200 border border-gray-200 rounded">
          {members.map((member) => (
            <li key={member._id} className="p-4 flex justify-between items-center hover:bg-gray-50">
              <div>
                <p className="font-medium">{member.userId?.name || 'Pending Onboarding'}</p>
                <p className="text-sm text-gray-500">{member.userId?.email}</p>
              </div>
              <div className="flex items-center gap-4">
                {member.isLead && (
                  <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">Lead</span>
                )}
                {member.userId?.reportAdmin && (
                  <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded">Report Admin</span>
                )}
                <button 
                  onClick={() => handleRemoveMember(member.userId?._id)} 
                  className="text-red-600 hover:text-red-900 text-sm"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
          {members.length === 0 && (
            <li className="p-4 text-gray-500 text-center">No members found.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
