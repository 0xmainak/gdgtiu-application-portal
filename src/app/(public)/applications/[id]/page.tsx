'use client';

import { ArrowLeft, CalendarClock, Check, CheckCircle2, ChevronDown, Loader2, Lock, Sparkles } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { useCurrentUser } from '@/hooks/use-current-user';
import { readError } from '@/lib/client';
import { MAX_LENGTH, validateFieldValue } from '@/lib/field-validation';
import { deadlineLabel, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

type Domain = { _id: string; name: string; slug?: string; description?: string; categoryId?: string };
type Field = {
  id: string;
  label: string;
  type: 'STRING' | 'LONG_TEXT' | 'INTEGER' | 'PHONE' | 'EMAIL' | 'URL' | 'SELECT';
  options?: string[];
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

const INPUT_PROPS: Partial<Record<Field['type'], React.InputHTMLAttributes<HTMLInputElement>>> = {
  STRING: { type: 'text' },
  URL: { type: 'url', inputMode: 'url', autoComplete: 'url', spellCheck: false },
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
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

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
  // Same format rules the server enforces (links, phone, email, dropdown choices, lengths)
  const formatErrors: Record<string, string> = {};
  for (const f of fields) {
    const message = validateFieldValue(f, answers[f.id]);
    if (message) formatErrors[f.id] = message;
  }
  const firstFormatError = fields.find((f) => formatErrors[f.id]);
  const totalSteps = requiredFields.length + 1;
  const doneSteps = requiredFields.length - missingFields.length + (selectedDomainIds.length > 0 ? 1 : 0);
  const progress = Math.round((doneSteps / totalSteps) * 100);

  const toggleDomain = (domainId: string) =>
    setSelectedDomainIds((ids) => (ids.includes(domainId) ? ids.filter((d) => d !== domainId) : [...ids, domainId]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (selectedDomainIds.length === 0 || missingFields.length > 0 || firstFormatError) {
      setShowErrors(true);
      const firstField = missingFields[0] ?? firstFormatError;
      const firstId = selectedDomainIds.length === 0 ? 'domains' : `field-${firstField?.id}`;
      document.getElementById(firstId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.error(
        selectedDomainIds.length === 0
          ? 'Pick at least one domain to apply for'
          : missingFields.length > 0
            ? 'Please fill in the required fields'
            : formatErrors[firstFormatError?.id ?? ''],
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

  if (success) return <PageWrapper><SuccessCard title={app.title} /></PageWrapper>;

  if (alreadyApplied) {
    return (
      <PageWrapper>
        <StateCard
          icon={<CheckCircle2 className="size-6 text-success" />}
          title="You've already applied"
          body={`Your application for ${app.title} is in. You can follow its progress from My applications.`}
          primary={{ href: '/my-applications', label: 'View my application' }}
        />
      </PageWrapper>
    );
  }

  if (!isOpen) {
    return (
      <PageWrapper>
        <StateCard
          icon={<CalendarClock className="size-6" />}
          title="This application is closed"
          body={`${app.title} is not accepting responses right now.`}
        />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-32 sm:px-6 lg:pb-20">
        <Link
          href="/applications"
          className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4" /> All open applications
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
          {/* Step 1: domains */}
          <section id="domains" className="relative z-20 scroll-mt-24 rounded-[24px] border border-white/5 bg-[#181a20] p-6 sm:p-8 shadow-2xl">
            <SectionHeading step="01" title="Choose your domain(s)" hint="Pick one or more. You can apply to several at once." />
            <div className="mt-6 relative">
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#1c1e26] p-4 text-left transition-colors hover:border-white/20 focus:outline-none focus-visible:ring-3 focus-visible:ring-primary/50"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                <span className={selectedDomainIds.length > 0 ? "text-foreground font-medium" : "text-muted-foreground"}>
                  {selectedDomainIds.length > 0 
                    ? `${selectedDomainIds.length} domain(s) selected` 
                    : "Select domain(s)..."}
                </span>
                <ChevronDown className={cn("size-5 text-muted-foreground transition-transform duration-200", isDropdownOpen && "rotate-180")} />
              </button>

              {isDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                  <div className="absolute z-50 mt-2 w-full rounded-xl border border-white/10 bg-[#1c1e26] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="max-h-80 overflow-y-auto p-2 space-y-4 relative z-50">
                    {domainGroups.map((group) => (
                      <div key={group.id}>
                        <p className="mb-2 px-2 font-mono text-[11px] font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2">
                          {group.name}
                          <span className="h-px flex-1 bg-border/50" aria-hidden />
                        </p>
                        <div className="grid gap-1">
                          {group.domains.map((domain) => {
                            const selected = selectedDomainIds.includes(domain._id);
                            return (
                              <label
                                key={domain._id}
                                className={cn(
                                  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                                  "hover:bg-muted/80",
                                  selected && "bg-primary/10 hover:bg-primary/15"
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
                                    'flex size-6 shrink-0 items-center justify-center rounded-md transition-colors',
                                    selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                                  )}
                                >
                                  {selected ? (
                                    <Check className="size-3" strokeWidth={3} />
                                  ) : (
                                    <DomainIcon slug={domain.slug} className="size-3" />
                                  )}
                                </span>
                                <div>
                                  <span className={cn("block text-sm font-semibold", selected ? "text-primary" : "text-foreground")}>
                                    {domain.name}
                                  </span>
                                  {domain.description && (
                                    <span className="block text-xs text-muted-foreground line-clamp-1">{domain.description}</span>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                </>
              )}
            </div>
            {showErrors && selectedDomainIds.length === 0 && (
              <p className="mt-3 text-sm text-destructive">Select at least one domain to continue.</p>
            )}
          </section>

          {/* Step 2: details */}
          <section className="relative z-10 rounded-[24px] border border-white/5 bg-[#181a20] p-6 sm:p-8 shadow-2xl">
            <SectionHeading step="02" title="Your details" hint="Fields marked * are required for the domain(s) you picked." />
            <div className="mt-6 space-y-6">
              {fields.map((field) => {
                const required = isFieldRequired(field, selectedCategoryIds);
                const missing = showErrors && required && !answers[field.id]?.trim();
                const formatError = showErrors || touched[field.id] ? formatErrors[field.id] : undefined;
                const errorText = missing ? `${field.label} is required.` : formatError;
                const invalid = !!errorText;
                const onChange = (value: string) => setAnswers((a) => ({ ...a, [field.id]: value }));
                const onBlur = () => setTouched((t) => ({ ...t, [field.id]: true }));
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
                    {field.type === 'LONG_TEXT' ? (
                      <>
                        <Textarea
                          id={`input-${field.id}`}
                          required={required}
                          aria-invalid={invalid || undefined}
                          aria-describedby={invalid ? `error-${field.id}` : undefined}
                          placeholder={field.placeholder || ''}
                          value={answers[field.id] ?? ''}
                          maxLength={MAX_LENGTH.LONG_TEXT}
                          rows={5}
                          onChange={(e) => onChange(e.target.value)}
                          onBlur={onBlur}
                          className="min-h-32 text-base md:text-sm"
                        />
                        <p className="text-right font-mono text-[11px] text-muted-foreground">
                          {(answers[field.id] ?? '').length}/{MAX_LENGTH.LONG_TEXT}
                        </p>
                      </>
                    ) : field.type === 'SELECT' ? (
                      <select
                        id={`input-${field.id}`}
                        required={required}
                        aria-invalid={invalid || undefined}
                        aria-describedby={invalid ? `error-${field.id}` : undefined}
                        value={answers[field.id] ?? ''}
                        onChange={(e) => onChange(e.target.value)}
                        onBlur={onBlur}
                        className={cn(
                          'h-11 w-full rounded-lg border border-input bg-input/30 px-3 text-base text-foreground outline-none md:text-sm',
                          'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
                          'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
                          !answers[field.id] && 'text-muted-foreground',
                        )}
                      >
                        <option value="" disabled>
                          {field.placeholder || 'Select an option'}
                        </option>
                        {(field.options ?? []).map((option) => (
                          <option key={option} value={option} className="bg-[#1c1e26] text-foreground">
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        id={`input-${field.id}`}
                        {...INPUT_PROPS[field.type]}
                        required={required}
                        aria-invalid={invalid || undefined}
                        aria-describedby={invalid ? `error-${field.id}` : undefined}
                        placeholder={field.placeholder || (field.type === 'URL' ? 'https://' : '')}
                        value={answers[field.id] ?? ''}
                        maxLength={MAX_LENGTH[field.type]}
                        onChange={(e) => onChange(e.target.value)}
                        onBlur={onBlur}
                        className="h-11 text-base md:text-sm"
                      />
                    )}
                    {invalid && (
                      <p id={`error-${field.id}`} className="text-sm text-destructive">
                        {errorText}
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
        <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#1E2028]/95 p-4 backdrop-blur-xl lg:sticky lg:top-24 lg:rounded-[24px] lg:border lg:border-white/5 lg:bg-[#181a20]/80 lg:p-6 lg:shadow-2xl">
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
                  <p className="text-sm text-muted-foreground">No domain(s) selected yet</p>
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
            <Button type="submit" disabled={submitting} className="h-12 shrink-0 px-8 lg:w-full bg-[#2452A2] hover:bg-[#1a3d7a] text-[#8ab4f8] hover:text-white rounded-[12px] text-[15px] font-bold tracking-wide transition-all duration-200 shadow-lg shadow-black/20">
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
    </PageWrapper>
  );
}

function PageWrapper({ children }: { children: React.ReactNode }) {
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
      {children}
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
          <Link href="/applications">Browse open applications</Link>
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
