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
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex-shrink-0 flex items-center">
              <h1 className="text-xl font-bold text-gray-900">GDG TIU Portal</h1>
            </div>
            <div className="flex space-x-4 items-center">
              <Link href="/" className="text-gray-600 hover:text-gray-900">
                Back to Active Applications
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-2xl font-bold mb-6">My Submissions</h2>
          
          {loading ? (
            <p>Loading...</p>
          ) : submissions.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100 text-center">
              <p className="text-gray-500">You haven't submitted any applications yet.</p>
              <Link href="/" className="mt-4 inline-block text-blue-600 hover:underline">
                View open applications
              </Link>
            </div>
          ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-md border border-gray-200">
              <ul className="divide-y divide-gray-200">
                {submissions.map((sub) => (
                  <li key={sub._id}>
                    <div className="px-4 py-4 sm:px-6 flex justify-between items-center">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{sub.applicationId?.title}</h3>
                        <p className="text-sm text-gray-500">
                          Submitted on {new Date(sub.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${sub.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 
                            sub.status === 'SHORTLISTED' ? 'bg-green-100 text-green-800' : 
                            sub.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 
                            'bg-blue-100 text-blue-800'}`}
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
        </div>
      </main>
    </div>
  );
}
