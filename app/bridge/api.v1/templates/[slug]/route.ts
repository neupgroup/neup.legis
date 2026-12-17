import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

type RouteContext = { params: Promise<{ slug: string }> };

// Resolve only a valid lowercase template slug--uuid route value.
async function findTemplate(routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return null;
  const slug = routeSlug.slice(0, separatorIndex);
  const id = routeSlug.slice(separatorIndex + 2);
  return prisma.template.findFirst({ where: { id, slug } });
}

// Return a template's public detail data for the native app.
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { slug } = await params;
    const template = await findTemplate(slug);
    if (!template) return NextResponse.json({ success: false, error: { code: 'template_not_found', description: 'Template not found.' } }, { status: 404 });
    return NextResponse.json({ success: true, result: { ...template, routeSlug: `${template.slug}--${template.id}` } });
  } catch (error) {
    console.error('Error fetching bridge template:', error);
    return NextResponse.json({ success: false, error: { code: 'template_unavailable', description: 'This template is temporarily unavailable.' } }, { status: 500 });
  }
}
