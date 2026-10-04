import { requireAdminPanelAccess } from '@/lib/auth/guards';
import ClientApplicationsPage from './ClientPage';

export default async function AdminApplicationsPage() {
  const { user, session } = await requireAdminPanelAccess();
  const isAdmin = session.role === 'superadmin' || user.isAdmin;
  
  return <ClientApplicationsPage isAdmin={isAdmin} />;
}
