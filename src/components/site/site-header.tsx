'use client';

import { LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { clearCurrentUser, useCurrentUser } from '@/hooks/use-current-user';
import { cn } from '@/lib/utils';
import { Wordmark } from './wordmark';

export function SiteHeader() {
  const user = useCurrentUser();
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearCurrentUser();
    router.push('/login');
    router.refresh();
  };

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      aria-current={pathname === href ? 'page' : undefined}
      className={cn(
        'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-white',
        'outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        pathname === href && 'text-white',
      )}
    >
      {label}
    </Link>
  );

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-[#1E2028]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark />

        <nav className="flex items-center gap-2" aria-label="Main">
          <span className="hidden sm:contents">{navLink('/applications', 'Applications')}</span>
          {user === undefined ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-white/5" />
          ) : user ? (
            <>
              <span className="hidden sm:contents">{navLink('/my-applications', 'My applications')}</span>
              <div className="ml-2 flex items-center gap-2 border-l border-white/10 pl-3 relative">
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="flex sm:hidden size-9 relative items-center justify-center rounded-xl bg-white/5 font-display text-sm font-bold text-white transition-all duration-300 hover:scale-105 focus:outline-none overflow-hidden"
                >
                  <Menu className={cn("absolute size-5 transition-all duration-300", isMenuOpen ? "rotate-90 opacity-0" : "rotate-0 opacity-100")} />
                  <X className={cn("absolute size-5 transition-all duration-300", isMenuOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0")} />
                </button>
                
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="hidden sm:flex size-9 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-blue-400 font-display text-sm font-bold text-white transition-all duration-300 hover:scale-105 hover:shadow-[0_0_15px_rgba(59,130,246,0.5)] focus:outline-none"
                >
                  {initial}
                </button>
                
                {/* Custom User Dropdown */}
                {isMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} />
                    <div className="fixed sm:absolute top-[72px] sm:top-full left-4 right-4 sm:left-auto sm:right-0 sm:mt-3 sm:w-64 rounded-2xl border border-white/5 bg-[#181a20] shadow-[0_10px_40px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-top-2 z-50">
                      <div className="p-4 border-b border-white/5 flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-blue-400 font-display text-sm font-bold text-white shadow-inner">
                          {initial}
                        </span>
                        <div className="overflow-hidden">
                          <p className="text-sm font-bold text-white truncate">{user.name || 'Applicant'}</p>
                          <p className="text-xs text-[#a1a1aa] truncate mt-0.5 font-medium">{user.email}</p>
                        </div>
                      </div>
                      <div className="p-2 flex flex-col gap-1">
                        <div className="sm:hidden flex flex-col gap-1 mb-2 border-b border-white/5 pb-2">
                          <Link
                            href="/applications"
                            onClick={() => setIsMenuOpen(false)}
                            className={cn(
                              "w-full text-left px-3 py-2.5 text-sm font-medium hover:bg-white/5 rounded-xl transition-colors",
                              pathname === "/applications" ? "text-white bg-white/5" : "text-muted-foreground"
                            )}
                          >
                            Applications
                          </Link>
                          <Link
                            href="/my-applications"
                            onClick={() => setIsMenuOpen(false)}
                            className={cn(
                              "w-full text-left px-3 py-2.5 text-sm font-medium hover:bg-white/5 rounded-xl transition-colors",
                              pathname === "/my-applications" ? "text-white bg-white/5" : "text-muted-foreground"
                            )}
                          >
                            My applications
                          </Link>
                        </div>
                        <button 
                          onClick={() => {
                            setIsMenuOpen(false);
                            handleLogout();
                          }} 
                          className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#f87171] hover:bg-[#ef4444]/10 rounded-xl flex items-center gap-2.5 transition-colors focus:outline-none"
                        >
                          <LogOut className="size-4" /> Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <Button asChild className="ml-2 h-9 px-5 bg-white text-black hover:bg-gray-200 font-semibold rounded-full border-0">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
