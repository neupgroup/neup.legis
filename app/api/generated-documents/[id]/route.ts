import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const document = await prisma.generatedDocument.findUnique({
      where: { id },
    });
    if (!document) {
      return NextResponse.json(
        { success: false, message: 'Document not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: document });
  } catch (error) {
    console.error('Error fetching document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}
