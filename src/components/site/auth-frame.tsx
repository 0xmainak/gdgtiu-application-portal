import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { SiteShell } from './site-shell';
import { Wordmark } from './wordmark';

/** Centered single-card layout shared by login, OTP verification and onboarding. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <div className="relative flex flex-col min-h-[calc(100vh-64px)] bg-[#1E2028] overflow-hidden">
        {/* Grid Pattern in corners */}
        <div 
          className="absolute top-0 left-0 w-1/3 h-1/2 opacity-20 pointer-events-none z-0"
          style={{
            backgroundImage: 'linear-gradient(#ea4335 1px, transparent 1px), linear-gradient(90deg, #ea4335 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            maskImage: 'radial-gradient(ellipse at top left, black 30%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at top left, black 30%, transparent 70%)'
          }}
        />
        <div 
          className="absolute bottom-0 right-0 w-1/3 h-1/2 opacity-20 pointer-events-none z-0"
          style={{
            backgroundImage: 'linear-gradient(#4285f4 1px, transparent 1px), linear-gradient(90deg, #4285f4 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            maskImage: 'radial-gradient(ellipse at bottom right, black 30%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at bottom right, black 30%, transparent 70%)'
          }}
        />

        <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Wordmark />
          <Link
            href="/applications"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" />
            Applications
          </Link>
        </header>
        <main className="relative z-10 flex flex-1 items-center justify-center px-4 pt-6 pb-20">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
      </div>
    </SiteShell>
  );
}

export function AuthCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[24px] border border-white/5 bg-[#181a20] p-6 shadow-2xl backdrop-blur sm:p-8">
      {eyebrow && (
        <p className="mb-3 font-mono text-xs tracking-wider text-primary uppercase">{eyebrow}</p>
      )}
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-7">{children}</div>
    </div>
  );
}
