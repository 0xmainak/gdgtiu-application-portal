'use client';

import { CalendarClock, Check, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/hooks/use-current-user';
import { deadlineLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

type OpenApp = { _id: string; title: string; endAt: string };
type ActiveApp = {
  _id: string;
  title: string;
  description?: string;
  endAt: string;
  domainIds: { _id: string; name: string }[];
};

export default function RolesPage() {
  const user = useCurrentUser();
  const [apps, setApps] = useState<ActiveApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [appliedAppIds, setAppliedAppIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/applications/active')
      .then((r) => (r.ok ? r.json() : []))
      .then((activeApps) => {
        if (Array.isArray(activeApps)) setApps(activeApps);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch('/api/applications/my-applications')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!Array.isArray(data)) return;
        setAppliedAppIds(new Set(data.map((sub: any) => sub.applicationId?._id ?? sub.applicationId)));
      })
      .catch(() => {});
  }, [user]);

  return (
    <div className="relative min-h-[calc(100vh-64px)] bg-[#1E2028] overflow-hidden">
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
      
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <SectionTitle eyebrow="Applications" title="Applications accepting responses">
          {!loading && apps.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {apps.length} open {apps.length === 1 ? 'application' : 'applications'}
            </p>
          )}
        </SectionTitle>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-60 rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : apps.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="size-10" />}
            title="No open roles right now"
            body="We're not recruiting at the moment. Check back when the next round opens."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {apps.map((app) => (
              <RoleCard key={app._id} app={app} applied={appliedAppIds.has(app._id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-3 font-mono text-xs tracking-[0.2em] text-[#4285F4] uppercase font-bold">{eyebrow}</p>
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl text-white">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-[#181a20]/50 px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex justify-center text-gray-500">{icon}</div>
      <h3 className="font-display text-xl font-semibold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-gray-400">{body}</p>
    </div>
  );
}

function RoleCard({ app, applied }: { app: ActiveApp; applied: boolean }) {
  const deadline = deadlineLabel(app.endAt);
  const domains = (app.domainIds ?? []).filter((d) => d?.name);

  return (
    <article className="group relative flex flex-col rounded-[24px] bg-[#181a20] border border-white/5 p-6 sm:p-8 transition-all duration-300 hover:bg-[#1c1f26] hover:border-white/10 hover:shadow-[0_10px_30px_rgba(0,0,0,0.2)]">
      <div className="mb-6 flex items-center justify-between gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold tracking-wide uppercase',
            deadline.urgent ? 'bg-[#EA4335]/10 text-[#EA4335]' : 'bg-[#e3e3e3]/5 text-[#a1a1aa]',
          )}
        >
          <CalendarClock className="size-3.5" />
          {deadline.label}
        </span>
        {applied && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34A853]/10 px-3 py-1.5 text-xs font-bold uppercase text-[#34A853]">
            <Check className="size-3.5" /> Applied
          </span>
        )}
      </div>

      <h3 className="font-sans text-2xl font-bold tracking-tight text-[#f4f4f5] mb-3">
        <Link
          href={applied ? '/my-applications' : `/applications/${app._id}`}
          className="outline-none after:absolute after:inset-0 after:rounded-[24px]"
        >
          {app.title}
        </Link>
      </h3>
      
      {app.description && (
        <p className="mt-2 line-clamp-3 text-sm text-[#a1a1aa] leading-relaxed flex-1 font-medium">
          {app.description}
        </p>
      )}

      <div className="mt-8 mb-10 flex flex-wrap gap-2" aria-label="Teams">
        {domains.length > 0 ? (
          domains.map((d) => (
            <span key={d._id} className="inline-flex items-center rounded-lg bg-[#27272a]/40 px-3 py-1.5 text-xs font-bold text-[#d4d4d8]">
              {d.name}
            </span>
          ))
        ) : (
          <span className="inline-flex items-center rounded-lg bg-[#27272a]/40 px-3 py-1.5 text-xs font-bold text-[#d4d4d8]">
            All teams
          </span>
        )}
      </div>

      <div className="mt-auto pt-2">
        <span className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3.5 text-sm font-bold transition-all duration-300",
          applied 
            ? "bg-[#27272a]/40 text-[#71717a]" 
            : "bg-[#4285F4] text-white group-hover:bg-[#3367d6] group-hover:shadow-[0_0_20px_rgba(66,133,244,0.4)]"
        )}>
          {applied ? 'View application' : 'Apply now'}
          <ArrowRight className={cn("size-4 transition-transform", !applied && "group-hover:translate-x-1")} />
        </span>
      </div>
    </article>
  );
}
