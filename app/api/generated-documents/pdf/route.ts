import { NextRequest, NextResponse } from 'next/server';
import { renderHtmlToPdf } from '@/lib/html-to-pdf';

export const runtime = 'nodejs';

// Generates a PDF response for a completed document body.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (typeof body.htmlContent !== 'string' || !body.htmlContent.trim()) {
      return NextResponse.json({ success: false, message: 'Document content is required.' }, { status: 400 });
    }
    const pdfBytes = await renderHtmlToPdf(body.htmlContent, { pageSetup: body.pageSetup });
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="generated-document.pdf"',
      },
    });
  } catch (error) {
    console.error('Error generating document PDF:', error);
    return NextResponse.json({ success: false, message: 'Failed to generate document PDF.' }, { status: 500 });
  }
}
