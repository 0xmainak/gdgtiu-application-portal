import { Toaster } from '@/components/ui/sonner';

/**
 * Dark, branded frame for every student-facing page (public, auth, onboarding).
 * The `dark` class scopes the student theme so the admin panel keeps its own styles.
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark relative isolate flex min-h-screen flex-col bg-background text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="bg-grid absolute inset-0" />
      </div>
      {children}
      <Toaster theme="dark" position="top-center" />
    </div>
  );
}
