import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

// Find a template by lowercase composite slug or an internal legacy identifier.
async function findTemplate(routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return prisma.template.findUnique({ where: { id: routeSlug } });
  return prisma.template.findFirst({ where: { slug: routeSlug.slice(0, separatorIndex), id: routeSlug.slice(separatorIndex + 2) } });
}

// Return template fields needed by document-generation screens.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const template = await findTemplate(slug);
    if (!template) return NextResponse.json({ success: false, error: { code: 'template_not_found', description: 'Template not found.' } }, { status: 404 });
    return NextResponse.json({ success: true, result: { ...template, routeSlug: `${template.slug}--${template.id}` } });
  } catch (error) {
    console.error('Error fetching bridge template details:', error);
    return NextResponse.json({ success: false, error: { code: 'template_unavailable', description: 'Template details are temporarily unavailable.' } }, { status: 500 });
  }
}
