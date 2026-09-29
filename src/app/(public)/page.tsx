'use client';

import { ArrowDown, ArrowRight, CalendarClock, Check, FileSearch, Layers, Mail, SearchX } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DomainIcon } from '@/components/site/domain-icon';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/hooks/use-current-user';
import { deadlineLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

type OpenApp = { _id: string; title: string; endAt: string };
type CatalogDomain = { _id: string; name: string; slug: string; description?: string; openApplications: OpenApp[] };
type Category = { _id: string; name: string; slug: string; domains: CatalogDomain[] };
type ActiveApp = {
  _id: string;
  title: string;
  description?: string;
  endAt: string;
  domainIds: { _id: string; name: string }[];
};

const STEPS = [
  { icon: Mail, title: 'Sign in with email', body: 'Get a one-time code in your inbox. No passwords to remember.' },
  { icon: Layers, title: 'Pick your teams', body: 'Apply to one or more teams in a single application, with your details pre-filled.' },
  { icon: FileSearch, title: 'Track your status', body: 'Follow your application from submitted to shortlisted, right here.' },
];

export default function Home() {
  const user = useCurrentUser();
  const [apps, setApps] = useState<ActiveApp[]>([]);
  const [catalog, setCatalog] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [appliedAppIds, setAppliedAppIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    Promise.all([
      fetch('/api/applications/active').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/domains').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([activeApps, categories]) => {
        if (Array.isArray(activeApps)) setApps(activeApps);
        if (Array.isArray(categories)) setCatalog(categories);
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

  const allDomains = useMemo(() => catalog.flatMap((c) => c.domains), [catalog]);
  const hiringDomains = allDomains.filter((d) => d.openApplications.length > 0);

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 md:pt-24 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
            {loading ? (
              <span className="h-3 w-40 animate-pulse rounded bg-muted" />
            ) : hiringDomains.length > 0 ? (
              <>
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-gdg-green opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-gdg-green" />
                </span>
                Recruiting now · {hiringDomains.length} {hiringDomains.length === 1 ? 'team' : 'teams'} hiring
              </>
            ) : (
              <>
                <span className="size-2 rounded-full bg-muted-foreground" /> Applications closed
              </>
            )}
          </div>

          <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-semibold tracking-tight">
            Build what&apos;s next with <span className="text-primary">GDG on Campus TIU</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Join the core team behind TIU&apos;s developer community. Run events, ship real projects and grow alongside
            people who love building as much as you do.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm">
              <a href="#roles">
                See open roles <ArrowDown />
              </a>
            </Button>
            {user ? (
              <Button asChild variant="outline" className="h-11 px-5 text-sm">
                <Link href="/my-applications">Track my application</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="h-11 px-5 text-sm">
                <a href="#teams">Explore teams</a>
              </Button>
            )}
          </div>

          <dl className="mt-12 grid max-w-md grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card/60">
            {[
              { label: 'Teams', value: allDomains.length },
              { label: 'Tracks', value: catalog.length },
              { label: 'Hiring now', value: hiringDomains.length },
            ].map((stat) => (
              <div key={stat.label} className="px-4 py-3">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">
                  {loading ? <span className="inline-block h-7 w-8 animate-pulse rounded bg-muted align-middle" /> : stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <TerminalCard domains={allDomains} loading={loading} />
      </section>

      {/* Open roles */}
      <section id="roles" className="scroll-mt-20 border-t border-border bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionTitle eyebrow="Open roles" title="Applications accepting responses">
            {!loading && apps.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {apps.length} open {apps.length === 1 ? 'application' : 'applications'}
              </p>
            )}
          </SectionTitle>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-60 rounded-2xl" />
              ))}
            </div>
          ) : apps.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="size-10" />}
              title="No open roles right now"
              body="We're not recruiting at the moment. Browse the teams below and check back when the next round opens."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {apps.map((app) => (
                <RoleCard key={app._id} app={app} applied={appliedAppIds.has(app._id)} />
              ))}
            </div>
          )}
        </div>
      </section>

      <TeamsSection catalog={catalog} loading={loading} />

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionTitle eyebrow="How it works" title="Apply in three steps" />
          <ol className="grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-border bg-card/60 p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <step.icon className="size-5" />
                  </span>
                  <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="font-display text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 font-mono text-xs tracking-wider text-primary uppercase">{eyebrow}</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex justify-center text-muted-foreground">{icon}</div>
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-muted-foreground">{body}</p>
    </div>
  );
}

function RoleCard({ app, applied }: { app: ActiveApp; applied: boolean }) {
  const deadline = deadlineLabel(app.endAt);
  const domains = (app.domainIds ?? []).filter((d) => d?.name);

  return (
    <article className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/50">
      <div className="mb-5 flex items-center justify-between gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]',
            deadline.urgent ? 'border-warning/30 bg-warning/10 text-warning' : 'border-border bg-muted text-muted-foreground',
          )}
        >
          <CalendarClock className="size-3" />
          {deadline.label}
        </span>
        {applied && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <Check className="size-3.5" /> Applied
          </span>
        )}
      </div>

      <h3 className="font-display text-xl font-semibold tracking-tight">
        <Link
          href={applied ? '/my-applications' : `/applications/${app._id}`}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          {app.title}
        </Link>
      </h3>
      {app.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{app.description}</p>}

      <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Teams">
        {domains.length > 0 ? (
          domains.map((d) => (
            <li key={d._id} className="rounded-md border border-border bg-background px-2 py-0.5 text-xs">
              {d.name}
            </li>
          ))
        ) : (
          <li className="rounded-md border border-border bg-background px-2 py-0.5 text-xs">All teams</li>
        )}
      </ul>

      <div className="mt-auto flex items-center justify-between pt-6 text-sm font-medium">
        <span className={applied ? 'text-muted-foreground' : 'text-primary'}>
          {applied ? 'View my application' : 'Apply now'}
        </span>
        <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
      </div>
    </article>
  );
}

function TeamsSection({ catalog, loading }: { catalog: Category[]; loading: boolean }) {
  const [activeTab, setActiveTab] = useState('all');
  const [hiringOnly, setHiringOnly] = useState(false);

  const tabs = [
    { id: 'all', label: 'All teams', domains: catalog.flatMap((c) => c.domains) },
    ...catalog.map((c) => ({ id: c._id, label: c.name, domains: c.domains })),
  ];
  const current = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const categoryOf = (domainId: string) => catalog.find((c) => c.domains.some((d) => d._id === domainId))?.name;
  const visible = current.domains.filter((d) => !hiringOnly || d.openApplications.length > 0);

  return (
    <section id="teams" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <SectionTitle eyebrow="Our teams" title="Find where you fit" />

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div role="tablist" aria-label="Filter teams by track" className="flex flex-wrap gap-2">
            {loading
              ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-9 w-28 rounded-full" />)
              : tabs.map((tab) => {
                  const selected = tab.id === current.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls="teams-panel"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                        'outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {tab.label}
                      <span
                        className={cn(
                          'rounded-full px-1.5 font-mono text-[11px]',
                          selected ? 'bg-primary-foreground/15' : 'bg-muted',
                        )}
                      >
                        {tab.domains.length}
                      </span>
                    </button>
                  );
                })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground select-none">
            <input
              type="checkbox"
              checked={hiringOnly}
              onChange={(e) => setHiringOnly(e.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            Hiring now only
          </label>
        </div>

        <div id="teams-panel" role="tabpanel" aria-label={current.label}>
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-40 rounded-2xl" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-10" />}
              title={hiringOnly ? 'No teams in this track are hiring' : 'No teams yet'}
              body={
                hiringOnly
                  ? 'Turn off “Hiring now only” to see every team, or check back when applications open.'
                  : 'Teams will appear here once they are added.'
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((domain) => (
                <TeamCard
                  key={domain._id}
                  domain={domain}
                  category={current.id === 'all' ? categoryOf(domain._id) : undefined}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function TeamCard({ domain, category }: { domain: CatalogDomain; category?: string }) {
  const open = domain.openApplications;
  const hiring = open.length > 0;
  // One open application → go straight to it; several → let the student choose from the roles list
  const href = open.length === 1 ? `/applications/${open[0]._id}` : '#roles';

  return (
    <li
      className={cn(
        'flex flex-col rounded-2xl border bg-card p-5 transition-colors',
        hiring ? 'border-border hover:border-primary/50' : 'border-border/60',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex size-11 items-center justify-center rounded-xl',
            hiring ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
          )}
        >
          <DomainIcon slug={domain.slug} className="size-5" />
        </span>
        {hiring ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
            <span className="size-1.5 rounded-full bg-success" /> Hiring
          </span>
        ) : (
          <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Not hiring</span>
        )}
      </div>

      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight">{domain.name}</h3>
      {category && <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{category}</p>}
      {domain.description && <p className="mt-2 text-sm text-muted-foreground">{domain.description}</p>}

      <div className="mt-auto pt-5">
        {hiring ? (
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Apply to {domain.name} <ArrowRight className="size-4" />
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Opens in a future recruitment round</p>
        )}
      </div>
    </li>
  );
}

function TerminalCard({ domains, loading }: { domains: CatalogDomain[]; loading: boolean }) {
  // Hiring teams first, then the rest
  const sorted = [...domains].sort((a, b) => Number(b.openApplications.length > 0) - Number(a.openApplications.length > 0));
  const shown = sorted.slice(0, 6);

  return (
    <div aria-hidden className="hidden sm:block">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/50">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="size-3 rounded-full bg-gdg-red/80" />
          <span className="size-3 rounded-full bg-gdg-yellow/80" />
          <span className="size-3 rounded-full bg-gdg-green/80" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">~/gdg-tiu</span>
        </div>
        <div className="space-y-2 p-5 font-mono text-[13px] leading-relaxed">
          <p>
            <span className="text-gdg-green">➜</span> <span className="text-primary">gdg</span> teams --campus tiu
          </p>
          {loading ? (
            <div className="space-y-2 py-1">
              <div className="h-3 w-40 animate-pulse rounded bg-muted" />
              <div className="h-3 w-32 animate-pulse rounded bg-muted" />
              <div className="h-3 w-36 animate-pulse rounded bg-muted" />
            </div>
          ) : shown.length > 0 ? (
            shown.map((d) => {
              const hiring = d.openApplications.length > 0;
              return (
                <p key={d._id} className="flex justify-between gap-6">
                  <span>
                    <span className={hiring ? 'text-gdg-green' : 'text-muted-foreground'}>{hiring ? '✓' : '·'}</span>{' '}
                    {d.name}
                  </span>
                  <span className={hiring ? 'text-gdg-green' : 'text-muted-foreground'}>{hiring ? 'hiring' : 'idle'}</span>
                </p>
              );
            })
          ) : (
            <p className="text-gdg-yellow">! no teams yet</p>
          )}
          {sorted.length > shown.length && (
            <p className="text-muted-foreground">+ {sorted.length - shown.length} more teams</p>
          )}
          <p className="pt-2">
            <span className="text-gdg-green">➜</span> <span className="text-primary">you</span> ready?{' '}
            <span className="inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-foreground" />
          </p>
        </div>
      </div>
    </div>
  );
}
