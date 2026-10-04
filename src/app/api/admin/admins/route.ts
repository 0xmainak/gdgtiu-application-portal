import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { requireSuperadmin } from '@/lib/auth/guards';

export async function GET(request: Request) {
  try {
    await requireSuperadmin();
    await dbConnect();
    const admins = await User.find({ isAdmin: true }).sort({ createdAt: -1 });
    return NextResponse.json(admins);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    await requireSuperadmin();
    await dbConnect();
    const { email } = await request.json();
    if (!email) throw new Error('Email is required');
    
    const emailNormalized = email.toLowerCase().trim();
    let user = await User.findOne({ emailNormalized });
    
    if (!user) {
      user = await User.create({
        email,
        emailNormalized,
        isAdmin: true,
      });
    } else {
      user.isAdmin = true;
      await user.save();
    }
    
    return NextResponse.json(user);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
