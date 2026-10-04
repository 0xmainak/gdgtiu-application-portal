import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { User } from '@/models/User';
import { requireSuperadmin } from '@/lib/auth/guards';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperadmin();
    await dbConnect();
    const { id } = await params;
    
    const user = await User.findById(id);
    if (!user) throw new Error('User not found');
    
    user.isAdmin = false;
    await user.save();
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
