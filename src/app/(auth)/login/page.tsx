'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const data = await res.json();
      if (data.redirect) {
        router.push(data.redirect);
      } else {
        let verifyUrl = `/login/verify?email=${encodeURIComponent(email)}`;
        if (data.debugOtp) {
          verifyUrl += `&debugOtp=${data.debugOtp}`;
        }
        router.push(verifyUrl);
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
          <h2 className="text-2xl font-medium tracking-tight text-[#202124]">GDG on campus TIU</h2>
          <p className="mt-2 text-sm text-[#5f6368]">Core Member Recruitment Portal</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="rounded-md shadow-sm">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#3c4043] mb-2">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="relative block w-full rounded-md border-[#dadce0] py-3 px-4 text-[#202124] focus:z-10 focus:ring-1 focus:ring-[#1a73e8] focus:border-[#1a73e8] border sm:text-sm transition-shadow placeholder-[#9aa0a6] outline-none"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          
          {error && (
            <div className="bg-[#fce8e6] text-[#c5221f] p-3 rounded-lg border border-[#fad2cf] text-sm">
              {error}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full justify-center rounded-full bg-[#1a73e8] px-4 py-3 text-sm font-medium text-white hover:bg-[#1557b0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a73e8] disabled:opacity-50 transition-colors shadow-sm"
            >
              {loading ? 'Sending OTP...' : 'Continue with Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
