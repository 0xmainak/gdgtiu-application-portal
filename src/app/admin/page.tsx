import Link from 'next/link';
import { requireSuperadmin } from '@/lib/auth/guards';

export default async function AdminDashboard() {
  await requireSuperadmin();

  const stats = [
    { name: 'Total Applications', stat: 'View', href: '/admin/applications', icon: '📝' },
    { name: 'Manage Domains', stat: 'View', href: '/admin/domains', icon: '🏢' },
    { name: 'Reports & Analytics', stat: 'View', href: '/admin/reports', icon: '📊' },
  ];

  return (
    <div className="p-8">
      <div className="md:flex md:items-center md:justify-between mb-8">
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
            Admin Dashboard
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className="relative overflow-hidden rounded-lg bg-white px-4 pb-12 pt-5 shadow sm:px-6 sm:pt-6 hover:bg-gray-50 transition-colors border border-gray-100"
          >
            <dt>
              <div className="absolute rounded-md bg-blue-500 p-3">
                <span className="text-white text-xl">{item.icon}</span>
              </div>
              <p className="ml-16 truncate text-sm font-medium text-gray-500">{item.name}</p>
            </dt>
            <dd className="ml-16 flex items-baseline pb-6 sm:pb-7">
              <p className="text-2xl font-semibold text-gray-900">{item.stat}</p>
              <div className="absolute inset-x-0 bottom-0 bg-gray-50 px-4 py-4 sm:px-6">
                <div className="text-sm">
                  <span className="font-medium text-blue-600 hover:text-blue-500">
                    Go to {item.name.toLowerCase()}<span className="sr-only"> {item.name}</span>
                  </span>
                </div>
              </div>
            </dd>
          </Link>
        ))}
      </div>
    </div>
  );
}
