import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { SiteShell } from './site-shell';
import { Wordmark } from './wordmark';

/** Centered single-card layout shared by login, OTP verification and onboarding. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Wordmark />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Open roles
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pt-6 pb-20">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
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
    <div className="rounded-2xl border border-border bg-card/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
      {eyebrow && (
        <p className="mb-3 font-mono text-xs tracking-wider text-primary uppercase">{eyebrow}</p>
      )}
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-7">{children}</div>
    </div>
  );
}
