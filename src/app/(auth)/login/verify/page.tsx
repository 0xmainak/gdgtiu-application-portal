'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';

function VerifyForm() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email');
  const debugOtp = searchParams.get('debugOtp');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      
      if (!data.onboardingCompleted) {
        router.push('/onboarding');
      } else {
        router.push('/admin/applications'); // Or '/' based on role
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8f9fa] p-4 font-sans">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-10 shadow-sm border border-[#dadce0]">
        <div className="text-center flex flex-col items-center">
          <Image src="/gdg.svg" alt="GDG Logo" width={56} height={56} className="mb-4" />
          <h2 className="text-2xl font-medium tracking-tight text-[#202124]">Verify your identity</h2>
          <p className="mt-2 text-sm text-[#5f6368]">Enter the OTP sent to <span className="font-medium text-[#202124]">{email}</span></p>
        </div>
        
        {debugOtp && (
          <div className="bg-[#e8f0fe] border border-[#d2e3fc] text-[#1967d2] px-4 py-3 rounded-lg relative text-center text-sm" role="alert">
            <strong className="font-medium">DEBUG MODE: </strong>
            <span className="block sm:inline">Your OTP is <b className="font-bold tracking-widest">{debugOtp}</b></span>
          </div>
        )}
        <form className="mt-8 space-y-6" onSubmit={handleVerify}>
          <div className="rounded-md shadow-sm">
            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-[#3c4043] mb-2 text-center">One-Time Password</label>
              <input
                id="otp"
                name="otp"
                type="text"
                required
                className="relative block w-full rounded-md border-[#dadce0] py-3 px-4 text-center text-2xl tracking-[0.5em] text-[#202124] focus:z-10 focus:ring-1 focus:ring-[#1a73e8] focus:border-[#1a73e8] border sm:leading-6 transition-shadow outline-none font-mono"
                placeholder="000000"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
              />
            </div>
          </div>
          
          {error && (
            <div className="bg-[#fce8e6] text-[#c5221f] p-3 rounded-lg border border-[#fad2cf] text-sm text-center">
              {error}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="group relative flex w-full justify-center rounded-full bg-[#1a73e8] px-4 py-3 text-sm font-medium text-white hover:bg-[#1557b0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a73e8] disabled:opacity-50 transition-colors shadow-sm"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">Loading...</div>}>
      <VerifyForm />
    </Suspense>
  );
}
