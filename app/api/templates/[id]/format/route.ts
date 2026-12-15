import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

// Resolves either a legacy id or a verified slug--id segment.
async function findTemplate(routeSegment: string) {
  const separatorIndex = routeSegment.lastIndexOf('--');
  if (separatorIndex < 0) return prisma.template.findUnique({ where: { id: routeSegment } });
  return prisma.template.findFirst({
    where: { slug: routeSegment.slice(0, separatorIndex), id: routeSegment.slice(separatorIndex + 2) },
  });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const template = await findTemplate(id);
    if (!template) return NextResponse.json({ success: false, message: 'Template not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: { body: template.body, title: template.title } });
  } catch (error) {
    console.error('Error fetching template body:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch template body' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const template = await findTemplate(id);
    if (!template) return NextResponse.json({ success: false, message: 'Template not found' }, { status: 404 });
    const body = await request.json();
    const updated = await prisma.template.update({
      where: { id: template.id },
      data: { body: typeof body.body === 'string' ? body.body : template.body },
    });
    return NextResponse.json({ success: true, data: { body: updated.body, title: updated.title } });
  } catch (error) {
    console.error('Error updating template body:', error);
    return NextResponse.json({ success: false, message: 'Failed to update template body' }, { status: 500 });
  }
}
