'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Globe, 
  BarChart3, 
  ShieldCheck, 
  Users, 
  UserCog, 
  LogOut,
  Menu,
  X
} from 'lucide-react';

export default function Sidebar({ userRole, isReportAdmin, isAdmin }: { userRole: string, isReportAdmin: boolean, isAdmin?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  // Close sidebar on route change for mobile
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const navItems = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, show: userRole === 'superadmin' || isAdmin, exact: true },
    { name: 'Applications', href: '/admin/applications', icon: FileText, show: true },
    { name: 'Domains', href: '/admin/domains', icon: Globe, show: userRole === 'superadmin' || isAdmin },
    { name: 'Reports', href: '/admin/reports', icon: BarChart3, show: true },
    { name: 'Audit Logs', href: '/admin/audit-logs', icon: ShieldCheck, show: userRole === 'superadmin' || isAdmin },
    { name: 'Admins', href: '/admin/admins', icon: Users, show: userRole === 'superadmin' },
    { name: 'Report Admins', href: '/admin/report-admins', icon: UserCog, show: userRole === 'superadmin' || isAdmin },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between h-16 px-4 bg-[#F8F7F2] border-b border-[#EBEAE4] sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 flex items-center justify-center">
            <Image src="/gdg.svg" alt="GDG Logo" width={24} height={24} className="object-contain" />
          </div>
          <h1 className="text-lg font-bold text-stone-800 tracking-tight">Admin Panel</h1>
        </div>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className="p-2 text-stone-600 hover:bg-stone-200/50 hover:text-stone-900 rounded-lg transition-colors border border-transparent hover:border-stone-200"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-stone-900/50 z-30 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)} 
        />
      )}

      {/* Sidebar Content */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-40
        w-64 bg-[#F8F7F2] border-r border-[#EBEAE4] flex flex-col shadow-sm
        transition-transform duration-300 ease-in-out h-screen md:h-auto
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Desktop Header & Mobile Drawer Header */}
        <div className="h-16 md:h-20 flex items-center justify-between px-6 border-b border-[#EBEAE4]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center">
              <Image src="/gdg.svg" alt="GDG Logo" width={28} height={28} className="object-contain" />
            </div>
            <h1 className="text-lg font-semibold text-stone-800 tracking-tight">Admin Panel</h1>
          </div>
          {/* Close button for Mobile Drawer inside the sidebar */}
          <button 
            onClick={() => setIsOpen(false)} 
            className="md:hidden p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-200/50 rounded-md transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent">
          {navItems.filter(item => item.show).map((item) => {
            const isActive = item.exact ? pathname === '/admin' : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link 
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-white text-stone-900 shadow-sm border border-[#EBEAE4] ring-1 ring-black/[0.02]' 
                    : 'text-stone-600 hover:bg-stone-200/40 hover:text-stone-900 border border-transparent'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-amber-600' : 'text-stone-400'} />
                {item.name}
              </Link>
            )
          })}
        </nav>
        
        <div className="p-4 border-t border-[#EBEAE4] bg-[#F8F7F2]">
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-3 w-full text-left px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-white hover:text-red-600 hover:shadow-sm hover:border hover:border-red-100 hover:ring-1 hover:ring-red-50 rounded-lg transition-all duration-200 border border-transparent"
          >
            <LogOut size={18} className="text-stone-400 group-hover:text-red-500" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
