import { NextResponse } from 'next/server';
import { OnboardingService } from '@/services/onboarding.service';

export async function POST(request: Request) {
  try {
    const { name, passoutYear } = await request.json();
    
    await OnboardingService.completeOnboarding(name, Number(passoutYear));
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Onboarding error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 400 });
  }
}
