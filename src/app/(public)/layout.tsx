'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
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
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-900 font-sans">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/" className="flex-shrink-0 flex items-center gap-3 group">
              <Image 
                src="/gdg.svg" 
                alt="GDG Logo" 
                width={40} 
                height={40} 
                className="group-hover:opacity-90 transition-opacity"
              />
              <span className="text-xl font-medium text-gray-700">
                GDG <span className="font-semibold text-gray-900">on campus TIU</span>
              </span>
            </Link>
            <div className="flex space-x-6 items-center">
              {user ? (
                <>
                  <Link 
                    href="/my-applications" 
                    className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    My Submissions
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="text-sm font-medium text-gray-600 hover:text-gray-900 border border-transparent hover:bg-gray-100 px-4 py-2 rounded-full transition-colors"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <Link 
                  href="/login" 
                  className="text-sm font-medium bg-[#1a73e8] hover:bg-[#1557b0] text-white px-5 py-2.5 rounded-full transition-colors shadow-sm"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>
      <div className="w-full">
        {children}
      </div>
    </div>
  );
}
