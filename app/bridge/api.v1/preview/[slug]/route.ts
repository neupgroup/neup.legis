import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { renderHtmlToPdf } from '@/lib/html-to-pdf';

export const runtime = 'nodejs';

// Resolves the generated document identifier from its title--id route slug.
function getDocumentId(slug: string) {
  const separatorIndex = slug.lastIndexOf('--');
  return separatorIndex < 0 ? slug : slug.slice(separatorIndex + 2);
}

// Returns the generated PDF itself so the browser opens its native PDF viewer.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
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
