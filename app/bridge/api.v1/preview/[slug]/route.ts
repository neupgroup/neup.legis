import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { renderHtmlToPdf } from '@/lib/html-to-pdf';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Resolves the generated document identifier from its title--id route slug.
function getDocumentId(slug: string) {
  const separatorIndex = slug.lastIndexOf('--');
  const id = separatorIndex < 0 ? '' : slug.slice(separatorIndex + 2);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null;
}

// Convert a document title into the lowercase route slug used alongside its UUID.
function slugifyDocumentName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Convert missing Ubuntu Chromium libraries into an actionable production error.
function getPdfRenderFailure(error: unknown) {
  const description = error instanceof Error ? error.message : 'The PDF renderer failed unexpectedly.';
  const missingLibrary = description.match(/error while loading shared libraries: ([^:]+): cannot open shared object file/i)?.[1];
  if (missingLibrary) {
    return {
      code: 'pdf_renderer_dependency_missing',
      description: `Production server is missing ${missingLibrary}. Run "sudo npm run install:playwright:deps" from the application directory, then restart the app.`,
    };
  }
  return { code: 'pdf_render_failed', description };
}

// Returns the generated PDF itself so the browser opens its native PDF viewer.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const profileId = new URL(request.url).searchParams.get('profile');
    const accountContext = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
    if (!accountContext.success) {
      return NextResponse.json({ success: false, error: { code: accountContext.code, description: accountContext.description } }, { status: accountContext.status });
    }
    const { slug } = await params;
    const documentId = getDocumentId(slug);
    if (!documentId) return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Generated document not found.' } }, { status: 404 });
    const document = await prisma.document.findUnique({ where: { id: documentId } });
    const generatedDocument = document?.creationMethod === 'generated'
      ? (document.details as { generationData?: { htmlContent?: string | null; pageSetup?: unknown } } | null)?.generationData
      : null;
    const requestedNameSlug = slug.slice(0, slug.lastIndexOf('--'));
    if (!document || document.createdBy !== accountContext.accountId || slugifyDocumentName(document.name) !== requestedNameSlug || !generatedDocument?.htmlContent) {
      return NextResponse.json({ success: false, message: 'Generated document not found.' }, { status: 404 });
    }
    const watermark = new URL(request.url).searchParams.get('watermark') === 'true';
    const pdfBytes = await renderHtmlToPdf(generatedDocument.htmlContent, { watermark, pageSetup: generatedDocument.pageSetup });
    const filename = `${document.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document'}${watermark ? '-copy' : ''}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error opening generated document PDF:', error);
    return NextResponse.json({
      success: false,
      message: 'Could not open the generated PDF.',
      error: getPdfRenderFailure(error),
    }, { status: 500 });
  }
}
