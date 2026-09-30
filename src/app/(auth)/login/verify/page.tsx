'use client';

import { Loader2, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AuthCard } from '@/components/site/auth-frame';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { clearCurrentUser } from '@/hooks/use-current-user';
import { readError, safeNext } from '@/lib/client';

const RESEND_COOLDOWN = 30;

function VerifyForm() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const next = safeNext(searchParams.get('next'));
  const [debugOtp, setDebugOtp] = useState(searchParams.get('debugOtp'));

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async (code: string) => {
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: code }),
      });

      if (!res.ok) throw new Error(await readError(res));

      const data = await res.json();
      clearCurrentUser();
      if (!data.onboardingCompleted) {
        router.push(next ? `/onboarding?next=${encodeURIComponent(next)}` : '/onboarding');
      } else {
        // The admin guard lets domain leads in and sends regular applicants back to "/"
        router.push(next ?? '/admin/applications');
      }
    } catch (err: any) {
      setError(err.message);
      setOtp('');
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    const res = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      toast.error(await readError(res));
      return;
    }
    const data = await res.json();
    if (data.debugOtp) setDebugOtp(data.debugOtp);
    setCooldown(RESEND_COOLDOWN);
    toast.success('A new code is on its way');
  };

  return (
    <AuthCard
      title="Check your inbox"
      description={
        <>
          We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>. Not there? Check
          your <span className="font-medium text-foreground">Spam</span> or Promotions folder.
        </>
      }
    >
      {debugOtp && (
        <div className="mb-6 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          <span className="font-mono text-xs uppercase">Debug mode</span> · Your code is{' '}
          <b className="font-mono tracking-widest">{debugOtp}</b>
        </div>
      )}

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          verify(otp);
        }}
      >
        <div className="flex justify-center">
          <InputOTP
            maxLength={6}
            value={otp}
            onChange={(v) => setOtp(v.replace(/\D/g, ''))}
            onComplete={verify}
            autoFocus
            disabled={loading}
            aria-label="One-time code"
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-12 font-mono text-lg sm:size-13" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" disabled={loading || otp.length !== 6} className="h-12 w-full bg-[#2452A2] hover:bg-[#1a3d7a] text-[#8ab4f8] hover:text-white rounded-[12px] text-[15px] font-bold tracking-wide transition-all duration-200 shadow-lg shadow-black/20">
          {loading ? (
            <>
              <Loader2 className="animate-spin" /> Verifying…
            </>
          ) : (
            'Verify and continue'
          )}
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm">
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          Use a different email
        </Link>
        <Button variant="ghost" size="sm" onClick={resend} disabled={cooldown > 0} className="text-primary">
          <RotateCw /> {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </Button>
      </div>
    </AuthCard>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
