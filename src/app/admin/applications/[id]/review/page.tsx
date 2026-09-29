'use client';

import { useEffect, useState, use } from 'react';

export default function ReviewDashboard({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState('latest');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [error, setError] = useState('');

  const fetchSubmissions = () => {
    setLoading(true);
    fetch(`/api/applications/${unwrappedParams.id}/reviews?direction=${direction}&status=${statusFilter}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setSubmissions(data);
        else if (data.error) setError(data.error);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSubmissions();
  }, [unwrappedParams.id, direction, statusFilter]);

  const handleReview = async (submissionId: string, status: string) => {
    try {
      const res = await fetch(`/api/submissions/${submissionId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      
      // Remove from pending list if status changed from pending
      if (statusFilter === 'PENDING') {
        setSubmissions(submissions.filter(s => s._id !== submissionId));
      } else {
        fetchSubmissions();
      }
    } catch (err: any) {
      alert(err.message);
      if (err.message.includes('Refreshing')) {
        fetchSubmissions();
      }
    }
  };

  return (
    <div className="p-8 h-screen flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Review Applications</h1>
        <div className="flex gap-4">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border-gray-300 rounded shadow-sm p-2 bg-white text-gray-900">
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="REJECTED">Rejected</option>
            <option value="REVIEW_LATER">Review Later</option>
          </select>
          <select value={direction} onChange={e => setDirection(e.target.value)} className="border-gray-300 rounded shadow-sm p-2 bg-white text-gray-900">
            <option value="latest">Sort: Latest First</option>
            <option value="earliest">Sort: Earliest First</option>
          </select>
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-500 p-4 rounded mb-6">{error}</div>}

      {loading ? (
        <p>Loading submissions...</p>
      ) : submissions.length === 0 ? (
        <div className="bg-white p-8 rounded shadow text-center text-gray-500">
          No submissions found matching criteria.
        </div>
      ) : (
        <div className="flex-1 overflow-auto bg-gray-50 rounded-lg p-4 space-y-6">
          {submissions.map(sub => (
            <div key={sub._id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex justify-between items-start mb-6 border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold">{sub.applicantSnapshot?.name}</h2>
                  <p className="text-gray-500">{sub.applicantSnapshot?.email} | Passout: {sub.applicantSnapshot?.passoutYear}</p>
                  {sub.domainIds && sub.domainIds.length > 0 && (
                    <p className="text-sm font-medium text-blue-600 mt-1">
                      Applied Domains: {sub.domainIds.map((d: any) => d.name).join(', ')}
                    </p>
                  )}
                </div>
                <div className="text-sm text-gray-500 text-right">
                  <p>Submitted: {new Date(sub.submittedAt).toLocaleString()}</p>
                  <p className="font-semibold mt-1">Status: {sub.status}</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                {sub.fieldSnapshot?.map((field: any) => (
                  <div key={field.id}>
                    <h3 className="text-sm font-semibold text-gray-700">{field.label}</h3>
                    <p className="mt-1 text-gray-900 bg-gray-50 p-3 rounded border border-gray-100 whitespace-pre-wrap">
                      {sub.answers?.[field.id] || <span className="text-gray-400 italic">No answer provided</span>}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button onClick={() => handleReview(sub._id, 'SHORTLISTED')} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                  Shortlist
                </button>
                <button onClick={() => handleReview(sub._id, 'REJECTED')} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                  Reject
                </button>
                <button onClick={() => handleReview(sub._id, 'REVIEW_LATER')} className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600">
                  Review Later
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
