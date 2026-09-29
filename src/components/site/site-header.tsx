'use client';

import { FileText, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { clearCurrentUser, useCurrentUser } from '@/hooks/use-current-user';
import { cn } from '@/lib/utils';
import { Wordmark } from './wordmark';

export function SiteHeader() {
  const user = useCurrentUser();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearCurrentUser();
    router.push('/login');
    router.refresh();
  };

  const navLink = (href: string, label: string, icon?: React.ReactNode) => (
    <Link
      href={href}
      aria-current={pathname === href ? 'page' : undefined}
      className={cn(
        'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
        'outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        pathname === href && 'text-foreground',
      )}
    >
      {icon ? (
        <>
          <span className="sm:hidden" aria-hidden>
            {icon}
          </span>
          <span className="sr-only sm:not-sr-only">{label}</span>
        </>
      ) : (
        label
      )}
    </Link>
  );

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark />

        <nav className="flex items-center gap-1" aria-label="Main">
          <span className="hidden sm:contents">{navLink('/', 'Open roles')}</span>
          {user === undefined ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          ) : user ? (
            <>
              {navLink('/my-applications', 'My applications', <FileText className="size-5" />)}
              <div className="ml-1 flex items-center gap-2 border-l border-border pl-2 sm:ml-2 sm:pl-3">
                <span
                  title={user.email}
                  className="flex size-8 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground"
                >
                  {initial}
                </span>
                <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sign out" title="Sign out">
                  <LogOut />
                </Button>
              </div>
            </>
          ) : (
            <Button asChild className="ml-2 h-9 px-4">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
