import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

// List published templates for the native app catalog.
export async function GET() {
  try {
    const templates = await prisma.template.findMany({ orderBy: { createdOn: 'desc' } });
    return NextResponse.json({ success: true, result: templates.map((template) => ({
      ...template,
      routeSlug: `${template.slug}--${template.id}`,
    })) });
  } catch (error) {
    console.error('Error listing bridge templates:', error);
    return NextResponse.json({ success: false, error: { code: 'templates_unavailable', description: 'Templates are temporarily unavailable.' } }, { status: 500 });
  }
}
