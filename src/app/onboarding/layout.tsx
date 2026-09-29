import type { Metadata } from 'next';
import { AuthFrame } from '@/components/site/auth-frame';

export const metadata: Metadata = { title: 'Complete your profile' };

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
