import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const document = await prisma.document.findUnique({
      where: { id },
    });
    if (!document || document.creationMethod !== 'generated') {
      return NextResponse.json(
        { success: false, message: 'Document not found' },
        { status: 404 }
      );
    }
    const generationData = (document.details as { generationData?: { templateId?: string; templateData?: Record<string, unknown>; htmlContent?: string | null } } | null)?.generationData;
    return NextResponse.json({
      success: true,
      data: {
        ...document,
        title: document.name,
        templateId: generationData?.templateId ?? '',
        htmlContent: generationData?.htmlContent ?? null,
        formData: generationData?.templateData ?? {},
        createdAt: document.createdOn,
      },
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}
