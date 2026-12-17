import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import type { Document as PrismaDocument } from '@/prisma/client';
import { getAppBasePath } from '@/lib/app-base-path';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

type GenerationData = { templateId?: string; templateData?: Record<string, unknown>; htmlContent?: string | null };
type DocumentDetails = { generationData?: GenerationData } | null;

// Format a generated document with its route slug and template metadata.
function toGeneratedDocumentResult(document: PrismaDocument) {
  const generationData = (document.details as DocumentDetails)?.generationData;
  const nameSlug = document.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return {
    slug: `${nameSlug}--${document.id}`,
    title: document.name,
    templateId: generationData?.templateId ?? '',
    htmlContent: generationData?.htmlContent ?? null,
    formData: generationData?.templateData ?? {},
    createdAt: document.createdOn,
    status: document.status,
  };
}

// List generated documents belonging to the authenticated or selected profile.
export async function GET(request: NextRequest) {
  try {
    const query = new URL(request.url).searchParams;
    const profile = await resolveProfileAccount(query.get('profile'), getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, error: { code: profile.code, description: profile.description } }, { status: profile.status });
    const templateId = query.get('templateId');
    const documents = await prisma.document.findMany({ where: { creationMethod: 'generated', createdBy: profile.accountId }, orderBy: { createdOn: 'desc' } });
    const result = documents.map(toGeneratedDocumentResult).filter((document) => !templateId || document.templateId === templateId);
    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error('Error listing profile generated documents:', error);
    return NextResponse.json({ success: false, error: { code: 'generated_documents_unavailable', description: 'Generated documents are temporarily unavailable.' } }, { status: 500 });
  }
}

// Create a generated document for the authenticated or selected account profile.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body.templateId !== 'string' || !body.templateId || typeof body.htmlContent !== 'string') {
      return NextResponse.json({ success: false, error: { code: 'document_content_required', description: 'Template and document content are required.' } }, { status: 400 });
    }
    const profile = await resolveProfileAccount(typeof body.profile === 'string' ? body.profile : null, getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, error: { code: profile.code, description: profile.description } }, { status: profile.status });
    const template = await prisma.template.findUnique({ where: { id: body.templateId }, select: { id: true } });
    if (!template) return NextResponse.json({ success: false, error: { code: 'template_not_found', description: 'Template not found.' } }, { status: 404 });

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
        status: 'active',
        details: { generationData: {
          templateId: body.templateId,
          templateData: body.formData && typeof body.formData === 'object' ? body.formData : {},
          htmlContent: body.htmlContent,
          pageSetup: body.pageSetup && typeof body.pageSetup === 'object' ? body.pageSetup : { size: 'A4', orientation: 'portrait' },
        } },
      },
    });
    return NextResponse.json({ success: true, result: toGeneratedDocumentResult(document) }, { status: 201 });
  } catch (error) {
    console.error('Error creating profile generated document:', error);
    return NextResponse.json({ success: false, error: { code: 'document_generation_failed', description: 'Could not create the generated document.' } }, { status: 500 });
  }
}
