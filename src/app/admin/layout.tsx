import { requireAdminPanelAccess } from '@/lib/auth/guards';
import Sidebar from './components/Sidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, session } = await requireAdminPanelAccess();

  return (
    <div className="min-h-screen bg-gray-100 flex text-gray-900">
      <Sidebar userRole={session.role} isReportAdmin={user.reportAdmin} />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
