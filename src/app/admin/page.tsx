import Link from 'next/link';
import { requireAdminPanelAccess } from '@/lib/auth/guards';
import { FileText, Globe, BarChart3, ArrowRight } from 'lucide-react';
import DashboardCharts from './components/DashboardCharts';

export default async function AdminDashboard() {
  const { user, session } = await requireAdminPanelAccess();

  const isSuperadmin = session.role === 'superadmin';
  const isAdmin = isSuperadmin || user.isAdmin;
  const isReportAdmin = isAdmin || user.reportAdmin;

  const stats = [
    { name: 'Total Applications', stat: 'Manage', href: '/admin/applications', icon: FileText, show: true },
    { name: 'Manage Domains', stat: 'Configure', href: '/admin/domains', icon: Globe, show: isAdmin },
    { name: 'Reports & Analytics', stat: 'View insights', href: '/admin/reports', icon: BarChart3, show: isReportAdmin },
  ].filter(s => s.show);

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <div className="mb-10">
        <h2 className="text-3xl font-bold tracking-tight text-stone-800">
          Admin Dashboard
        </h2>
        <p className="mt-2 text-stone-500">Welcome back. Manage your platform settings and view insights here.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)] border border-[#EBEAE4] hover:shadow-lg hover:shadow-amber-900/5 hover:border-amber-200 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-100 group-hover:bg-amber-100 transition-colors">
                  <Icon className="h-6 w-6 text-amber-600" />
                </div>
                <ArrowRight className="h-5 w-5 text-stone-300 group-hover:text-amber-500 transition-colors transform group-hover:translate-x-1" />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-500">{item.name}</p>
                <p className="mt-1 text-2xl font-semibold text-stone-800">{item.stat}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Analytics Charts */}
      <DashboardCharts />
    </div>
  );
}
