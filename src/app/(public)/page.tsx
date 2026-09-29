'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => {
        if (res.ok) return res.json();
        return null;
      })
      .then(data => {
        if (data && data.user) {
          setUser(data.user);
        }
      })
      .catch(err => console.error('Error fetching user:', err));

    fetch('/api/applications/active')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setApps(data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex-shrink-0 flex items-center">
              <h1 className="text-xl font-bold text-gray-900">GDG TIU Portal</h1>
            </div>
            <div className="flex space-x-4 items-center">
              {user ? (
                <>
                  <Link href="/my-applications" className="text-gray-600 hover:text-gray-900">
                    My Applications
                  </Link>
                  <button onClick={handleLogout} className="text-gray-600 hover:text-gray-900">
                    Logout
                  </button>
                </>
              ) : (
                <Link href="/login" className="text-gray-600 hover:text-gray-900">
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-2xl font-bold mb-6">Active Recruitment Campaigns</h2>
          
          {loading ? (
            <p>Loading applications...</p>
          ) : apps.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100 text-center">
              <p className="text-gray-500">No active applications found right now. Please check back later.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {apps.map(app => (
                <div key={app._id} className="bg-white overflow-hidden shadow-sm border border-gray-100 rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">{app.title}</h3>
                    <p className="mt-1 max-w-2xl text-sm text-gray-500">For all available domains</p>
                    <p className="mt-4 text-sm text-gray-600 line-clamp-3">{app.description}</p>
                    
                    <div className="mt-6">
                      <Link 
                        href={`/applications/${app._id}`}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
                      >
                        View Application
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
