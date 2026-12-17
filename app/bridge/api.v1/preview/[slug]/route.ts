import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { renderHtmlToPdf } from '@/lib/html-to-pdf';
import { validateAndUpsertAccount } from '@/lib/authenticated-account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Resolves the generated document identifier from its title--id route slug.
function getDocumentId(slug: string) {
  const separatorIndex = slug.lastIndexOf('--');
  return separatorIndex < 0 ? slug : slug.slice(separatorIndex + 2);
}

// Use x-auth exclusively when present; use account cookies only when the header is absent.
function getAuthToken(request: Request) {
  if (request.headers.has('x-auth')) return request.headers.get('x-auth');

  const cookieHeader = request.headers.get('cookie') || '';
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('auth='))
    || cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('auth_account='));
  if (!cookie) return null;
  try {
    return decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1));
  } catch {
    return null;
  }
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
    const authentication = await validateAndUpsertAccount(getAuthToken(request));
    if (!authentication.authenticated) {
      return NextResponse.json({ success: false, error: { code: authentication.error, description: authentication.description } }, { status: authentication.status });
    }
    const { slug } = await params;
    const documentId = getDocumentId(slug);
    const document = await prisma.document.findUnique({ where: { id: documentId } });
    const generatedDocument = document?.creationMethod === 'generated'
      ? (document.details as { generationData?: { htmlContent?: string | null; pageSetup?: unknown } } | null)?.generationData
      : null;
    if (!document || !generatedDocument?.htmlContent) {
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
