import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import type { Document as PrismaDocument } from '@/prisma/client';
import { getAppBasePath } from '@/lib/app-base-path';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

type GenerationData = {
  templateId?: string;
  templateData?: Record<string, unknown>;
  htmlContent?: string | null;
};

type DocumentDetails = { generationData?: GenerationData } | null;

// Adapts unified document rows to the existing generated-document API response shape.
function toGeneratedDocumentResponse(document: PrismaDocument) {
  const generationData = (document.details as DocumentDetails)?.generationData;
  return {
    ...document,
    title: document.name,
    templateId: generationData?.templateId ?? '',
    htmlContent: generationData?.htmlContent ?? null,
    formData: generationData?.templateData ?? {},
    createdAt: document.createdOn,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const templateId = searchParams.get('templateId');
    const profile = await resolveProfileAccount(searchParams.get('profile'), getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, message: profile.description }, { status: profile.status });
    const documents = await prisma.document.findMany({
      where: { creationMethod: 'generated', createdBy: profile.accountId },
      orderBy: { createdOn: 'desc' },
    });
    const matchingDocuments = documents
      .map(toGeneratedDocumentResponse)
      .filter((document) => !templateId || document.templateId === templateId);
    return NextResponse.json({ success: true, data: matchingDocuments });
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
    if (typeof body.templateId !== 'string' || !body.templateId || typeof body.htmlContent !== 'string') {
      return NextResponse.json({ success: false, message: 'Template and document content are required.' }, { status: 400 });
    }
    const profile = await resolveProfileAccount(typeof body.profile === 'string' ? body.profile : null, getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, message: profile.description }, { status: profile.status });
    const id = crypto.randomUUID();
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Generated document';
    const titleSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180) || 'document';
    const documentSlug = `${titleSlug}--${id}`;
    const document = await prisma.document.create({
      data: {
        id,
        name: title.slice(0, 256),
        url: `${getAppBasePath()}/bridge/api.v1/preview/${documentSlug}`.slice(0, 256),
        creationMethod: 'generated',
        createdBy: profile.accountId,
        status: body.status === 'completed' ? 'active' : 'pending',
        details: {
          generationData: {
            templateId: body.templateId,
            templateData: body.formData ?? {},
            htmlContent: body.htmlContent ?? null,
            pageSetup: body.pageSetup && typeof body.pageSetup === 'object' ? body.pageSetup : { size: 'A4', orientation: 'portrait' },
          },
        },
      },
    });
    return NextResponse.json({ success: true, data: toGeneratedDocumentResponse(document) });
  } catch (error) {
    console.error('Error creating document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create document' },
      { status: 500 }
    );
  }
}
