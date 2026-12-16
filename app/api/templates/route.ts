import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { randomUUID } from 'node:crypto';

// Converts a template title into a lowercase hyphen-separated slug.
function createTemplateSlug(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'template';
}

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { createdOn: 'desc' },
    });
    return NextResponse.json({ success: true, data: templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const pageSetup = {
      size: ['A4', 'Letter', 'Legal', 'A3'].includes(body.pageSetup?.size) ? body.pageSetup.size : 'A4',
      orientation: body.pageSetup?.orientation === 'landscape' ? 'landscape' : 'portrait',
      margins: { top: 96, right: 96, bottom: 96, left: 96 },
      header: '',
      footer: '',
    };
    if (!title || !description) {
      return NextResponse.json(
        { success: false, message: 'Template name and description are required.' },
        { status: 400 }
      );
    }

    const id = randomUUID();
    const slug = `${createTemplateSlug(title)}-${id.slice(0, 8)}`;
    const template = await prisma.template.create({
      data: {
        id,
        slug,
        title,
        description,
        pageSetup,
      },
    });
    return NextResponse.json({ success: true, data: { slug: `${template.slug}--${template.id}` } }, { status: 201 });
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create template' },
      { status: 500 }
    );
  }
}
