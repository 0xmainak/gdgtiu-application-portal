'use client';

import { ArrowRight, Loader2, Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthCard } from '@/components/site/auth-frame';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clearCurrentUser } from '@/hooks/use-current-user';
import { readError, safeNext } from '@/lib/client';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (!res.ok) throw new Error(await readError(res));

      const data = await res.json();
      if (data.redirect) {
        router.push(data.redirect);
        return;
      }

      if (data.bypassed) {
        clearCurrentUser();
        if (!data.onboardingCompleted) {
          router.push(next ? `/onboarding?next=${encodeURIComponent(next)}` : '/onboarding');
        } else {
          router.push(next ?? '/admin/applications');
        }
        return;
      }

      const params = new URLSearchParams({ email: email.trim() });
      if (data.debugOtp) params.set('debugOtp', data.debugOtp);
      if (next) params.set('next', next);
      router.push(`/login/verify?${params}`);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Sign in to apply">
      <form className="space-y-5" onSubmit={handleLogin}>
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 pl-9 text-base md:text-sm"
            />
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={loading || !email} className="h-12 w-full bg-[#2452A2] hover:bg-[#1a3d7a] text-[#8ab4f8] hover:text-white rounded-[12px] text-[15px] font-bold tracking-wide transition-all duration-200 shadow-lg shadow-black/20">
          {loading ? (
            <>
              <Loader2 className="animate-spin" /> Sending code…
            </>
          ) : (
            <>
              Continue <ArrowRight />
            </>
          )}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        New here? Signing in creates your account automatically.
      </p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
