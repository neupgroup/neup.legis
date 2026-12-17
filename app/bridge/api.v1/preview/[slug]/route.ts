import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { renderHtmlToPdf } from '@/lib/html-to-pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ACCOUNT_AUTH_URL = 'https://neupgroup.com/account/bridge/api.v1/auth/me';

// Resolves the generated document identifier from its title--id route slug.
function getDocumentId(slug: string) {
  const separatorIndex = slug.lastIndexOf('--');
  return separatorIndex < 0 ? slug : slug.slice(separatorIndex + 2);
}

// Validate the app's x-auth token with the Neup account service before serving a private document.
async function isAuthenticatedRequest(request: Request) {
  const cookieHeader = request.headers.get('cookie') || '';
  try {
    const accountCookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('auth_account='))?.slice('auth_account='.length);
    const token = request.headers.get('x-auth') || (accountCookie ? decodeURIComponent(accountCookie) : '');
    if (!token) return false;
    const response = await fetch(ACCOUNT_AUTH_URL, {
      headers: { Accept: 'application/json', 'x-auth-account': token },
      cache: 'no-store',
    });
    if (!response.ok) return false;
    const body = await response.json() as Record<string, unknown>;
    return body.success !== false && !body.error && Boolean(body.accountId || body.id || body.account || body.profile || body.profileInfo);
  } catch {
    return false;
  }
}

// Returns the generated PDF itself so the browser opens its native PDF viewer.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    if (!await isAuthenticatedRequest(request)) {
      return NextResponse.json({ success: false, message: 'A valid account token is required.' }, { status: 401 });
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
    return NextResponse.json({ success: false, message: 'Could not open the generated PDF.' }, { status: 500 });
  }
}
