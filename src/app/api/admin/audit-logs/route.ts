import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongoose';
import { AuditLog } from '@/models/AuditLog';
import { requireAdmin } from '@/lib/auth/guards';

export async function GET(request: Request) {
  try {
    await requireAdmin();
    await dbConnect();
    
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
    const limit = 50;
    
    await import('@/models/User'); // ensure populated ref model is loaded
    
    const logs = await AuditLog.find()
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
      
    const total = await AuditLog.countDocuments();
    
    return NextResponse.json({
      logs,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
