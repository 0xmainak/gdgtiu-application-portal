'use client';

import { ArrowLeft, CalendarClock, Check, CheckCircle2, Loader2, Lock, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DomainIcon } from '@/components/site/domain-icon';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/hooks/use-current-user';
import { readError } from '@/lib/client';
import { deadlineLabel, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

type Domain = { _id: string; name: string; slug?: string; description?: string; categoryId?: string };
type Field = {
  id: string;
  label: string;
  type: 'STRING' | 'INTEGER' | 'PHONE' | 'EMAIL';
  required: boolean;
  requiredType?: 'ALL' | 'CATEGORY' | 'OPTIONAL';
  requiredCategoryIds?: string[];
  order: number;
  description?: string;
  placeholder?: string;
  autofill?: 'NONE' | 'NAME' | 'EMAIL' | 'PASSOUT_YEAR';
};
type AppData = {
  app: { _id: string; title: string; description?: string; status: string; startAt: string; endAt: string };
  version: { fields: Field[] };
  allDomains: Domain[];
  categories?: { _id: string; name: string }[];
};

const INPUT_PROPS: Record<Field['type'], React.InputHTMLAttributes<HTMLInputElement>> = {
  STRING: { type: 'text' },
  INTEGER: { type: 'number', inputMode: 'numeric' },
  PHONE: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  EMAIL: { type: 'email', autoComplete: 'email' },
};

function isFieldRequired(field: Field, selectedCategoryIds: string[]) {
  if (field.requiredType === 'ALL') return true;
  if (field.requiredType === 'OPTIONAL') return false;
  if (field.requiredType === 'CATEGORY') {
    return field.requiredCategoryIds?.some((c) => selectedCategoryIds.includes(c)) ?? false;
  }
  return field.required;
}

export default function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const user = useCurrentUser();

  const [appData, setAppData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedDomainIds, setSelectedDomainIds] = useState<string[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  // Signed-out visitors go to login and come straight back here afterwards
  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(`/applications/${id}`)}`);
  }, [user, id, router]);

  useEffect(() => {
    fetch(`/api/applications/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res, 'Application not found'));
        return res.json();
      })
      .then((data: AppData) => {
        setAppData(data);
        if (data.allDomains?.length === 1) setSelectedDomainIds([data.allDomains[0]._id]);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/applications/my-applications')
      .then((res) => (res.ok ? res.json() : []))
      .then((subs) => {
        if (Array.isArray(subs) && subs.some((s: any) => (s.applicationId?._id ?? s.applicationId) === id)) {
          setAlreadyApplied(true);
        }
      })
      .catch(() => {});
  }, [user, id]);

  const fields = useMemo(
    () => [...(appData?.version?.fields ?? [])].sort((a, b) => a.order - b.order),
    [appData],
  );

  // Pre-fill from the user's profile once both are loaded
  useEffect(() => {
    if (!user || fields.length === 0) return;
    setAnswers((prev) => {
      const next = { ...prev };
      for (const f of fields) {
        if (next[f.id]) continue;
        if (f.autofill === 'EMAIL') next[f.id] = user.email ?? '';
        else if (f.autofill === 'NAME') next[f.id] = user.name ?? '';
        else if (f.autofill === 'PASSOUT_YEAR') next[f.id] = user.passoutYear?.toString() ?? '';
      }
      return next;
    });
  }, [user, fields]);

  const selectedCategoryIds = useMemo(
    () =>
      (appData?.allDomains ?? [])
        .filter((d) => selectedDomainIds.includes(d._id))
        .map((d) => String(d.categoryId)),
    [appData, selectedDomainIds],
  );

  // Teams grouped by track, in the order the categories were returned
  const domainGroups = useMemo(() => {
    const domains = appData?.allDomains ?? [];
    const cats = appData?.categories ?? [];
    const groups = cats
      .map((c) => ({ id: c._id, name: c.name, domains: domains.filter((d) => String(d.categoryId) === c._id) }))
      .filter((g) => g.domains.length > 0)
      .sort((a, b) => b.domains.length - a.domains.length);
    const other = domains.filter((d) => !cats.some((c) => c._id === String(d.categoryId)));
    if (other.length > 0) groups.push({ id: 'other', name: groups.length ? 'Other' : 'Teams', domains: other });
    return groups;
  }, [appData]);

  const requiredFields = fields.filter((f) => isFieldRequired(f, selectedCategoryIds));
  const missingFields = requiredFields.filter((f) => !answers[f.id]?.trim());
  const totalSteps = requiredFields.length + 1;
  const doneSteps = requiredFields.length - missingFields.length + (selectedDomainIds.length > 0 ? 1 : 0);
  const progress = Math.round((doneSteps / totalSteps) * 100);

  const toggleDomain = (domainId: string) =>
    setSelectedDomainIds((ids) => (ids.includes(domainId) ? ids.filter((d) => d !== domainId) : [...ids, domainId]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (selectedDomainIds.length === 0 || missingFields.length > 0) {
      setShowErrors(true);
      const firstId = selectedDomainIds.length === 0 ? 'domains' : `field-${missingFields[0].id}`;
      document.getElementById(firstId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.error(
        selectedDomainIds.length === 0 ? 'Pick at least one team to apply for' : 'Please fill in the required fields',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/applications/${id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...answers, selectedDomainIds }),
      });
      if (res.status === 409) {
        setAlreadyApplied(true);
        return;
      }
      if (!res.ok) throw new Error(await readError(res, 'Could not submit your application'));
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setSubmitError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user === undefined) return <FormSkeleton />;

  if (loadError || !appData?.app) {
    return (
      <StateCard
        icon={<Lock className="size-6" />}
        title="We couldn't find this application"
        body={loadError || 'It may have been removed or the link is incorrect.'}
      />
    );
  }

  const { app } = appData;
  const now = Date.now();
  const isOpen =
    app.status === 'PUBLISHED' && new Date(app.startAt).getTime() <= now && new Date(app.endAt).getTime() >= now;
  const deadline = deadlineLabel(app.endAt);

  if (success) return <SuccessCard title={app.title} />;

  if (alreadyApplied) {
    return (
      <StateCard
        icon={<CheckCircle2 className="size-6 text-success" />}
        title="You've already applied"
        body={`Your application for ${app.title} is in. You can follow its progress from My applications.`}
        primary={{ href: '/my-applications', label: 'View my application' }}
      />
    );
  }

  if (!isOpen) {
    return (
      <StateCard
        icon={<CalendarClock className="size-6" />}
        title="This application is closed"
        body={`${app.title} is not accepting responses right now.`}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-32 sm:px-6 lg:pb-20">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All open roles
      </Link>

      <header className="mb-10 max-w-3xl">
        <p className="mb-3 font-mono text-xs tracking-wider text-primary uppercase">Application</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{app.title}</h1>
        {app.description && (
          <p className="mt-4 text-lg whitespace-pre-wrap text-muted-foreground">{app.description}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs',
              deadline.urgent ? 'border-warning/30 bg-warning/10 text-warning' : 'border-border bg-muted/60',
            )}
          >
            <CalendarClock className="size-3.5" /> {deadline.label}
          </span>
          <span className="text-muted-foreground">Closes {formatDate(app.endAt)}</span>
        </div>
      </header>

      <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="space-y-8">
          {/* Step 1: teams */}
          <section id="domains" className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-8">
            <SectionHeading step="01" title="Choose your teams" hint="Pick one or more. You can apply to several at once." />
            <div className="mt-6 space-y-7">
              {domainGroups.map((group) => (
                <fieldset key={group.id}>
                  <legend className="mb-3 flex w-full items-center gap-2 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                    {group.name}
                    <span className="h-px flex-1 bg-border" aria-hidden />
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {group.domains.map((domain) => {
                      const selected = selectedDomainIds.includes(domain._id);
                      return (
                        <label
                          key={domain._id}
                          className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                            'has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
                            selected ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/40',
                          )}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={selected}
                            onChange={() => toggleDomain(domain._id)}
                          />
                          <span
                            className={cn(
                              'flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors',
                              selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {selected ? (
                              <Check className="size-4" strokeWidth={3} />
                            ) : (
                              <DomainIcon slug={domain.slug} className="size-4" />
                            )}
                          </span>
                          <span>
                            <span className="block font-display font-semibold">{domain.name}</span>
                            {domain.description && (
                              <span className="mt-1 block text-sm text-muted-foreground">{domain.description}</span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
            {showErrors && selectedDomainIds.length === 0 && (
              <p className="mt-3 text-sm text-destructive">Select at least one team to continue.</p>
            )}
          </section>

          {/* Step 2: details */}
          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <SectionHeading step="02" title="Your details" hint="Fields marked * are required for the teams you picked." />
            <div className="mt-6 space-y-6">
              {fields.map((field) => {
                const required = isFieldRequired(field, selectedCategoryIds);
                const invalid = showErrors && required && !answers[field.id]?.trim();
                const prefilled = field.autofill && field.autofill !== 'NONE' && !!answers[field.id];
                return (
                  <div key={field.id} id={`field-${field.id}`} className="scroll-mt-24 space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <Label htmlFor={`input-${field.id}`}>
                        {field.label}
                        {required ? (
                          <span className="text-destructive" aria-hidden>
                            *
                          </span>
                        ) : (
                          <span className="font-normal text-muted-foreground">(optional)</span>
                        )}
                      </Label>
                      {prefilled && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Sparkles className="size-3" /> From your profile
                        </span>
                      )}
                    </div>
                    {field.description && <p className="text-sm text-muted-foreground">{field.description}</p>}
                    <Input
                      id={`input-${field.id}`}
                      {...INPUT_PROPS[field.type]}
                      required={required}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? `error-${field.id}` : undefined}
                      placeholder={field.placeholder || ''}
                      value={answers[field.id] ?? ''}
                      onChange={(e) => setAnswers((a) => ({ ...a, [field.id]: e.target.value }))}
                      className="h-11 text-base md:text-sm"
                    />
                    {invalid && (
                      <p id={`error-${field.id}`} className="text-sm text-destructive">
                        {field.label} is required.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}
        </div>

        {/* Summary: sticky sidebar on desktop, bottom bar on mobile */}
        <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 p-4 backdrop-blur-xl lg:sticky lg:top-24 lg:rounded-2xl lg:border lg:bg-card/60 lg:p-6">
          <div className="mx-auto flex max-w-6xl items-center gap-4 lg:block">
            <div className="flex-1 lg:mb-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">Progress</span>
                <span className="font-mono text-muted-foreground">{progress}%</span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Application progress"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-5 hidden lg:block">
                <p className="mb-2 text-sm font-medium">Applying for</p>
                {selectedDomainIds.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No teams selected yet</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {appData.allDomains
                      .filter((d) => selectedDomainIds.includes(d._id))
                      .map((d) => (
                        <li key={d._id} className="rounded-md bg-primary/15 px-2 py-0.5 text-xs text-primary">
                          {d.name}
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>
            <Button type="submit" disabled={submitting} className="h-11 shrink-0 px-5 lg:w-full">
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" /> Submitting…
                </>
              ) : (
                'Submit application'
              )}
            </Button>
          </div>
          <p className="mt-4 hidden text-xs text-muted-foreground lg:block">
            You can submit once. Double-check your answers before sending.
          </p>
        </aside>
      </form>
    </div>
  );
}

function SectionHeading({ step, title, hint }: { step: string; title: string; hint: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="font-mono text-sm text-primary">{step}</span>
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function StateCard({
  icon,
  title,
  body,
  primary,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  primary?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl border border-border bg-card">
        {icon}
      </div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-muted-foreground">{body}</p>
      <div className="mt-8 flex justify-center gap-3">
        {primary && (
          <Button asChild className="h-10 px-4">
            <Link href={primary.href}>{primary.label}</Link>
          </Button>
        )}
        <Button asChild variant="outline" className="h-10 px-4">
          <Link href="/">Browse open roles</Link>
        </Button>
      </div>
    </div>
  );
}

function SuccessCard({ title }: { title: string }) {
  const steps = [
    'The core team reviews every application',
    'Shortlisted applicants get an email with next steps',
    'Your status updates live in My applications',
  ];
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <div className="rounded-3xl border border-border bg-card/70 p-8 text-center shadow-2xl shadow-black/40 sm:p-10">
        <div className="relative mx-auto mb-6 flex size-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-success/20" />
          <span className="relative flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-8" strokeWidth={2.5} />
          </span>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Application submitted</h1>
        <p className="mt-3 text-muted-foreground">
          Thanks for applying to <span className="text-foreground">{title}</span>. Here&apos;s what happens next:
        </p>
        <ol className="mt-8 space-y-3 text-left">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-4 py-3 text-sm">
              <span className="font-mono text-xs text-primary">0{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild className="h-11 px-5">
            <Link href="/my-applications">Track my application</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href="/">Back to open roles</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6">
      <Skeleton className="mb-8 h-5 w-32" />
      <Skeleton className="mb-4 h-12 w-2/3 max-w-xl" />
      <Skeleton className="mb-10 h-6 w-1/2 max-w-md" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
        <Skeleton className="hidden h-64 rounded-2xl lg:block" />
      </div>
    </div>
  );
}
