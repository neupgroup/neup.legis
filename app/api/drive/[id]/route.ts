import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = await prisma.driveItem.findUnique({
      where: { id },
    });
    if (!item) {
      return NextResponse.json(
        { success: false, message: 'Drive item not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching drive item:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch drive item' },
      { status: 500 }
    );
  }
}
