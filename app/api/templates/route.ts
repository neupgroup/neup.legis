import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { createdAt: 'desc' },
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
    const template = await prisma.template.create({
      data: {
        title: body.title,
        description: body.description,
        language: body.language,
        aiRequired: body.aiRequired || false,
        format: body.format,
        notes: body.notes,
      },
    });
    return NextResponse.json({ success: true, data: template });
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create template' },
      { status: 500 }
    );
  }
}
