'use client';

import { ArrowRight, Loader2, Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AuthCard } from '@/components/site/auth-frame';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    <AuthCard
      eyebrow="Core team recruitment"
      title="Sign in to apply"
      description="Enter your email and we'll send you a 6-digit code. No password needed."
    >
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

        <Button type="submit" disabled={loading || !email} className="h-11 w-full text-sm">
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
