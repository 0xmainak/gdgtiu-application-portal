import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { requireAdmin } from '@/lib/auth/guards';

export async function GET(request: Request) {
  try {
    await requireAdmin();
    await dbConnect();
    const admins = await User.find({ reportAdmin: true }).sort({ createdAt: -1 });
    return NextResponse.json(admins);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    await dbConnect();
    const { email } = await request.json();
    if (!email) throw new Error('Email is required');
    
    const emailNormalized = email.toLowerCase().trim();
    let user = await User.findOne({ emailNormalized });
    
    if (!user) {
      user = await User.create({
        email,
        emailNormalized,
        reportAdmin: true,
      });
    } else {
      user.reportAdmin = true;
      await user.save();
    }
    
    return NextResponse.json(user);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    if (!userId) throw new Error('userId is required');

    await dbConnect();
    const user = await User.findById(userId);
    if (user) {
      user.reportAdmin = false;
      await user.save();
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
