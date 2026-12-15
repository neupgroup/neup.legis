import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET() {
  try {
    const items = await prisma.driveItem.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    console.error('Error fetching drive items:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch drive items' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const item = await prisma.driveItem.create({
      data: {
        title: body.title,
        category: body.category,
        status: body.status || 'Placeholder',
      },
    });
    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error creating drive item:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create drive item' },
      { status: 500 }
    );
  }
}
