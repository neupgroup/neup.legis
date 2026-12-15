import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const template = await prisma.template.findUnique({
      where: { id },
      select: { format: true, title: true },
    });
    if (!template) {
      return NextResponse.json(
        { success: false, message: 'Template not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: template });
  } catch (error) {
    console.error('Error fetching template format:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch template format' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const template = await prisma.template.update({
      where: { id },
      data: { format: body.format },
    });
    return NextResponse.json({ success: true, data: template });
  } catch (error) {
    console.error('Error updating template format:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update template format' },
      { status: 500 }
    );
  }
}
