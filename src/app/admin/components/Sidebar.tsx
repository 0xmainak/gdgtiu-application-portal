'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function Sidebar({ userRole, isReportAdmin }: { userRole: string, isReportAdmin: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-900">GDG on campus TIU Admin</h1>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2">
        {userRole === 'superadmin' && (
          <Link 
            href="/admin"
            className={`block px-4 py-2 rounded-md ${pathname === '/admin' ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Dashboard
          </Link>
        )}
        <Link 
          href="/admin/applications"
          className={`block px-4 py-2 rounded-md ${pathname.startsWith('/admin/applications') ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}`}
        >
          Applications
        </Link>
        {userRole === 'superadmin' && (
          <Link 
            href="/admin/domains"
            className={`block px-4 py-2 rounded-md ${pathname.startsWith('/admin/domains') ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Domains
          </Link>
        )}
        <Link 
          href="/admin/reports"
          className={`block px-4 py-2 rounded-md ${pathname.startsWith('/admin/reports') ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}`}
        >
          Reports
        </Link>
      </nav>
      <div className="p-4 border-t border-gray-200">
        <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md">
          Logout
        </button>
      </div>
    </aside>
  );
}
