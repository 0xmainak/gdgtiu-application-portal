'use client';

import { ArrowRight, Check, Inbox } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getStatusMeta, StatusBadge } from '@/components/site/status-badge';
import { useCurrentUser } from '@/hooks/use-current-user';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

type Submission = {
  _id: string;
  status: string;
  submittedAt: string;
  reviewedAt?: string;
  applicationId?: { _id: string; title: string; whatsappGroupLink?: string } | null;
  domainIds?: { _id: string; name: string }[];
  domainReviews?: {
    domainId: string;
    status: string;
    attendance: string;
  }[];
};

const DOMAIN_STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-[#1c1e26] text-muted-foreground border-white/10',
  REVIEW_LATER: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  SHORTLISTED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  REJECTED: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
};

const DOMAIN_STATUS_LABELS: Record<string, string> = {
  PENDING: 'In review',
  REVIEW_LATER: 'Review later',
  SHORTLISTED: 'Shortlisted',
  REJECTED: 'Not selected',
};

// Where each status sits on the submitted → review → decision track
const STAGE: Record<string, number> = { PENDING: 0, REVIEW_LATER: 1, SHORTLISTED: 2, REJECTED: 2 };

export default function MyApplicationsPage() {
  const user = useCurrentUser();
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user === null) router.replace('/login?next=/my-applications');
    if (!user) return;
    fetch('/api/applications/my-applications')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => Array.isArray(data) && setSubmissions(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, router]);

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
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-wider text-primary uppercase">Dashboard</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight">My applications</h1>
          {user?.name && <p className="mt-2 text-muted-foreground">Signed in as {user.name}</p>}
        </div>
        <Button asChild variant="outline" className="h-10 px-4 border-white/10 hover:bg-white/5">
          <Link href="/applications">
            Browse open applications <ArrowRight />
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-white/10 bg-[#181a20]/60 px-6 py-16 text-center shadow-2xl">
          <Inbox className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h2 className="font-display text-xl font-semibold">No applications yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            When you apply to a domain, you&apos;ll be able to follow its progress here.
          </p>
          <Button asChild className="mt-6 h-12 px-8 bg-[#2452A2] hover:bg-[#1a3d7a] text-[#8ab4f8] hover:text-white rounded-[12px] text-[15px] font-bold tracking-wide transition-all duration-200 shadow-lg shadow-black/20">
            <Link href="/applications">See open applications</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {submissions.map((sub) => (
            <SubmissionCard key={sub._id} sub={sub} />
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}

function SubmissionCard({ sub }: { sub: Submission }) {
  const meta = getStatusMeta(sub.status);
  const stage = STAGE[sub.status] ?? 0;
  const rejected = sub.status === 'REJECTED';
  const track = [
    { label: 'Submitted', date: sub.submittedAt },
    { label: 'In review', date: stage >= 1 ? sub.reviewedAt : undefined },
    { label: rejected ? 'Not selected' : stage >= 2 ? 'Shortlisted' : 'Decision', date: stage >= 2 ? sub.reviewedAt : undefined },
  ];

  const getDomainStatus = (domainId: string) => {
    if (sub.domainReviews) {
      const review = sub.domainReviews.find((r) => 
        r.domainId === domainId || (r.domainId as any)._id === domainId || String(r.domainId) === domainId
      );
      if (review) return review.status;
    }
    return sub.status || 'PENDING';
  };

  const isShortlistedInAnyDomain = sub.domainIds?.some((d) => getDomainStatus(d._id) === 'SHORTLISTED') || sub.status === 'SHORTLISTED';

  return (
    <li className="rounded-[24px] border border-white/5 bg-[#181a20] p-6 sm:p-7 shadow-2xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {sub.applicationId?.title ?? 'Application no longer available'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Submitted {formatDate(sub.submittedAt)}</p>
        </div>
        <StatusBadge status={sub.status} />
      </div>

      {sub.domainIds && sub.domainIds.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Teams applied for">
          {sub.domainIds.map((d) => {
            const domainStatus = getDomainStatus(d._id);
            return (
              <li key={d._id} className={cn("rounded-md border px-2 py-0.5 text-xs flex items-center gap-1.5", DOMAIN_STATUS_STYLES[domainStatus] || DOMAIN_STATUS_STYLES.PENDING)}>
                <span>{d.name}</span>
                <span className="h-1 w-1 rounded-full bg-current opacity-50" />
                <span className="font-semibold uppercase tracking-wider text-[10px]">{DOMAIN_STATUS_LABELS[domainStatus] || domainStatus}</span>
              </li>
            );
          })}
        </ul>
      )}

      {/* Progress track */}
      <ol className="mt-7 grid grid-cols-3 gap-2" aria-label="Application progress">
        {track.map((step, i) => {
          const reached = i <= stage;
          const isLast = i === track.length - 1;
          return (
            <li key={step.label} aria-current={i === stage ? 'step' : undefined}>
              <div
                className={cn(
                  'mb-3 h-1 rounded-full',
                  reached ? (isLast && rejected ? 'bg-destructive/70' : meta.dot) : 'bg-muted',
                )}
              />
              <p className={cn('flex items-center gap-1 text-sm', reached ? 'font-medium' : 'text-muted-foreground')}>
                {reached && !(isLast && rejected) && <Check className="size-3.5" />}
                {step.label}
              </p>
              {step.date && reached && (
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{formatDate(step.date)}</p>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-6 rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">{meta.description}</p>
      
      {isShortlistedInAnyDomain && sub.applicationId?.whatsappGroupLink && (
        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4">
          <h3 className="font-semibold text-emerald-500 mb-1">WhatsApp Group for Shortlisted Candidates</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Congratulations on being shortlisted! Please join our WhatsApp group for further updates.
          </p>
          <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <a href={sub.applicationId.whatsappGroupLink} target="_blank" rel="noopener noreferrer">
              Join WhatsApp Group
            </a>
          </Button>
        </div>
      )}
    </li>
  );
}
