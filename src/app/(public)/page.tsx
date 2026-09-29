'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [appliedAppIds, setAppliedAppIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/applications/active')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setApps(data);
        }
      })
      .finally(() => setLoading(false));

    fetch('/api/applications/my-applications')
      .then(res => {
        if (res.ok) return res.json();
        return [];
      })
      .then(data => {
        if (Array.isArray(data)) {
          const applied = new Set<string>();
          data.forEach(sub => {
            if (sub.applicationId && sub.applicationId._id) {
              applied.add(sub.applicationId._id);
            } else if (sub.applicationId) {
              applied.add(sub.applicationId);
            }
          });
          setAppliedAppIds(applied);
        }
      })
      .catch(() => {
        // Ignore errors (e.g. if user is not logged in)
      });
  }, []);

  return (
    <main className="w-full">
      {/* Hero Section */}
      <div className="bg-white border-b border-[#dadce0] py-16 px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-4xl md:text-5xl font-medium text-[#202124] tracking-tight mb-4">
          Join Google Developer Groups on campus TIU
        </h1>
        <p className="max-w-2xl mx-auto text-lg text-[#5f6368]">
          Explore open positions and be part of a vibrant community of developers. Build your skills, network with peers, and create impactful projects.
        </p>
      </div>

      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-medium text-[#202124]">Active Campaigns</h2>
        </div>
        
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1a73e8]"></div>
          </div>
        ) : apps.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-sm border border-[#dadce0] text-center">
            <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-2 text-lg font-medium text-[#202124]">No active campaigns</h3>
            <p className="mt-1 text-[#5f6368]">We are not actively recruiting right now. Please check back later!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map(app => {
              const hasApplied = appliedAppIds.has(app._id);
              
              return (
                <div 
                  key={app._id} 
                  className="group flex flex-col bg-white overflow-hidden border border-[#dadce0] rounded-xl hover:shadow-md transition-shadow duration-200"
                >
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        Open
                      </span>
                      <span className="text-xs text-[#5f6368]">
                        Ends {new Date(app.endAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-xl font-medium text-[#202124] mb-2 group-hover:text-[#1a73e8] transition-colors">
                      {app.title}
                    </h3>
                    <p className="mt-2 text-[#5f6368] text-sm line-clamp-3 flex-1">
                      {app.description}
                    </p>
                    
                    <div className="mt-8 pt-4 border-t border-[#f1f3f4]">
                      {hasApplied ? (
                        <div className="w-full inline-flex justify-center items-center px-4 py-2 border border-[#dadce0] text-sm font-medium rounded-full text-[#5f6368] bg-[#f8f9fa] cursor-not-allowed">
                          <svg className="w-4 h-4 mr-2 text-[#34A853]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                          Already Applied
                        </div>
                      ) : (
                        <Link 
                          href={`/applications/${app._id}`}
                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-sm text-white bg-[#1a73e8] hover:bg-[#1557b0] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a73e8] transition-colors"
                        >
                          Apply Now
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
