'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function MyApplicationsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/applications/my-applications')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setSubmissions(data);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-medium text-[#202124]">My Submissions</h1>
        <Link 
          href="/" 
          className="text-sm font-medium text-[#1a73e8] hover:text-[#1557b0] bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-full transition-colors"
        >
          View open applications
        </Link>
      </div>
      
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1a73e8]"></div>
        </div>
      ) : submissions.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border border-[#dadce0] text-center">
          <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="mt-2 text-lg font-medium text-[#202124]">No applications found</h3>
          <p className="mt-1 text-[#5f6368]">You haven't applied to any positions yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#dadce0] overflow-hidden">
          <ul className="divide-y divide-[#dadce0]">
            {submissions.map((sub) => (
              <li key={sub._id} className="hover:bg-[#f8f9fa] transition-colors duration-150">
                <div className="px-6 py-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-[#202124] mb-1">{sub.applicationId?.title}</h3>
                    <p className="text-sm text-[#5f6368]">
                      Submitted on {new Date(sub.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className={`px-4 py-1.5 inline-flex text-xs font-medium rounded-full border
                      ${sub.status === 'PENDING' ? 'bg-[#fef7e0] text-[#b06000] border-[#fce8b2]' : 
                        sub.status === 'SHORTLISTED' ? 'bg-[#e6f4ea] text-[#137333] border-[#ceead6]' : 
                        sub.status === 'REJECTED' ? 'bg-[#fce8e6] text-[#c5221f] border-[#fad2cf]' : 
                        'bg-[#e8f0fe] text-[#1967d2] border-[#d2e3fc]'}`}
                    >
                      {sub.status === 'REVIEW_LATER' ? 'UNDER REVIEW' : sub.status}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
