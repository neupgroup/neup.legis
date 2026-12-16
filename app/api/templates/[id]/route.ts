import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

type RouteContext = { params: Promise<{ id: string }> };

// Resolves a template by the slug--id route segment and verifies both values.
async function findTemplateByRouteSegment(routeSegment: string) {
  const separatorIndex = routeSegment.lastIndexOf('--');
  if (separatorIndex < 0) {
    return prisma.template.findUnique({ where: { id: routeSegment } });
  }
  const slug = routeSegment.slice(0, separatorIndex);
  const id = routeSegment.slice(separatorIndex + 2);
  return prisma.template.findFirst({ where: { id, slug } });
}

// Returns a stable composite route slug for a template.
function getTemplateRouteSlug(template: { slug: string; id: string }) {
  return `${template.slug}--${template.id}`;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id: routeSegment } = await params;
    const template = await findTemplateByRouteSegment(routeSegment);
    if (!template) {
      return NextResponse.json({ success: false, message: 'Template not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: { ...template, routeSlug: getTemplateRouteSlug(template) } });
  } catch (error) {
    console.error('Error fetching template:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch template' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { id: routeSegment } = await params;
    const existing = await findTemplateByRouteSegment(routeSegment);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Template not found' }, { status: 404 });
    }
    const body = await request.json();
    const template = await prisma.template.update({
      where: { id: existing.id },
      data: {
        title: typeof body.title === 'string' ? body.title.trim() : existing.title,
        description: typeof body.description === 'string' ? body.description.trim() : existing.description,
        body: typeof body.body === 'string' ? body.body : existing.body,
        ...(body.pageSetup && typeof body.pageSetup === 'object' ? {
          pageSetup: {
            ...existing.pageSetup as object,
            size: ['A4', 'Letter', 'Legal', 'A3'].includes(body.pageSetup.size) ? body.pageSetup.size : 'A4',
            orientation: body.pageSetup.orientation === 'landscape' ? 'landscape' : 'portrait',
          },
        } : {}),
        ...(body.fields !== undefined ? { fields: body.fields } : {}),
      },
    });
    return NextResponse.json({ success: true, data: { ...template, routeSlug: getTemplateRouteSlug(template) } });
  } catch (error) {
    console.error('Error updating template:', error);
    return NextResponse.json({ success: false, message: 'Failed to update template' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id: routeSegment } = await params;
    const existing = await findTemplateByRouteSegment(routeSegment);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Template not found' }, { status: 404 });
    }
    await prisma.template.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting template:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete template' }, { status: 500 });
  }
}
