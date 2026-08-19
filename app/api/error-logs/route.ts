import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/core/database/prisma';

export async function GET() {
  try {
    const logs = await prisma.errorLog.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    console.error('Error fetching error logs:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch error logs' },
      { status: 500 }
    );
  }
}
