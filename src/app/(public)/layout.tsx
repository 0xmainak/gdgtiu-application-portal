import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { SiteShell } from '@/components/site/site-shell';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </SiteShell>
  );
}
