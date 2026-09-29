import { cn } from '@/lib/utils';

type Status = 'PENDING' | 'REVIEW_LATER' | 'SHORTLISTED' | 'REJECTED';

export const STATUS_META: Record<Status, { label: string; description: string; className: string; dot: string }> = {
  PENDING: {
    label: 'Submitted',
    description: 'Your application is in the queue. The core team will review it soon.',
    className: 'border-gdg-blue/30 bg-gdg-blue/10 text-[oklch(0.8_0.1_257)]',
    dot: 'bg-gdg-blue',
  },
  REVIEW_LATER: {
    label: 'Under review',
    description: 'A reviewer has looked at your application and will come back to it.',
    className: 'border-warning/30 bg-warning/10 text-warning',
    dot: 'bg-warning',
  },
  SHORTLISTED: {
    label: 'Shortlisted',
    description: 'Congratulations! You have been shortlisted. Watch your email for next steps.',
    className: 'border-success/30 bg-success/10 text-success',
    dot: 'bg-success',
  },
  REJECTED: {
    label: 'Not selected',
    description: 'Thank you for applying. We could not take your application forward this time.',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
};

export function getStatusMeta(status: string) {
  return STATUS_META[status as Status] ?? STATUS_META.PENDING;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        meta.className,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
