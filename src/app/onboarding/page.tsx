'use client';

import { ArrowRight, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthCard } from '@/components/site/auth-frame';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearCurrentUser } from '@/hooks/use-current-user';
import { readError, safeNext } from '@/lib/client';
import { cn } from '@/lib/utils';

// Server accepts 2020–2035; offer the years a current student could plausibly graduate in
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => THIS_YEAR - 1 + i).filter((y) => y >= 2020 && y <= 2035);

function OnboardingForm() {
  const [name, setName] = useState('');
  const [passoutYear, setPassoutYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), passoutYear }),
      });

      if (!res.ok) throw new Error(await readError(res));

      clearCurrentUser();
      router.push(next ?? '/');
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard
      eyebrow="Almost there"
      title="Tell us about you"
      description="We'll use this to pre-fill your applications. You only do this once."
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            required
            autoFocus
            autoComplete="name"
            placeholder="e.g. Priya Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 text-base md:text-sm"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Passout year</legend>
          <div className="grid grid-cols-3 gap-2">
            {YEARS.map((year) => (
              <button
                key={year}
                type="button"
                aria-pressed={passoutYear === year}
                onClick={() => setPassoutYear(year)}
                className={cn(
                  'h-11 rounded-lg border border-input font-mono text-sm transition-colors dark:bg-input/30',
                  'outline-none hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50',
                  passoutYear === year && 'border-primary bg-primary/15 text-primary dark:bg-primary/15',
                )}
              >
                {year}
              </button>
            ))}
          </div>
        </fieldset>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={loading || !name.trim() || !passoutYear} className="h-11 w-full">
          {loading ? (
            <>
              <Loader2 className="animate-spin" /> Saving…
            </>
          ) : (
            <>
              Continue <ArrowRight />
            </>
          )}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingForm />
    </Suspense>
  );
}
