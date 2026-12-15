import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const templateId = searchParams.get('templateId');
    const documents = await prisma.generatedDocument.findMany({
      where: templateId ? { templateId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: documents });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const document = await prisma.generatedDocument.create({
      data: {
        title: body.title,
        templateId: body.templateId,
        htmlContent: body.htmlContent,
        status: body.status || 'draft',
        formData: body.formData,
      },
    });
    return NextResponse.json({ success: true, data: document });
  } catch (error) {
    console.error('Error creating document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create document' },
      { status: 500 }
    );
  }
}
