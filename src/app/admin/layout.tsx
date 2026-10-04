import { requireAdminPanelAccess } from '@/lib/auth/guards';
import Sidebar from './components/Sidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, session } = await requireAdminPanelAccess();

  return (
    <div className="h-screen bg-[#FDFCF7] flex flex-col md:flex-row text-stone-800 font-sans selection:bg-amber-100 selection:text-amber-900 overflow-hidden">
      <Sidebar userRole={session.role} isReportAdmin={user.reportAdmin} isAdmin={user.isAdmin} />
      <main className="flex-1 overflow-y-auto bg-[#FDFCF7] relative shadow-inner">
        {children}
      </main>
    </div>
  );
}
