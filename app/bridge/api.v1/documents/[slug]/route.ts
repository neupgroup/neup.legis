import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

type RouteContext = { params: Promise<{ slug: string }> };

// Convert a document title to the lowercase composite slug format.
function slugifyDocumentName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Update the document status after matching both the slug and UUID.
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { slug: routeSlug } = await params;
    const separatorIndex = routeSlug.lastIndexOf('--');
    if (separatorIndex < 0) return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    const slug = routeSlug.slice(0, separatorIndex);
    const id = routeSlug.slice(separatorIndex + 2);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    }
    const body = await request.json();
    if (!['active', 'pending', 'trashed', 'deleted'].includes(body.status)) {
      return NextResponse.json({ success: false, error: { code: 'invalid_document_status', description: 'Enter a valid document status.' } }, { status: 400 });
    }
    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || slugifyDocumentName(document.name) !== slug) {
      return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    }
    const updated = await prisma.document.update({ where: { id }, data: { status: body.status } });
    return NextResponse.json({ success: true, result: { slug: `${slugifyDocumentName(updated.name)}--${updated.id}`, status: updated.status } });
  } catch (error) {
    console.error('Error updating bridge document:', error);
    return NextResponse.json({ success: false, error: { code: 'document_update_failed', description: 'Could not update this document.' } }, { status: 500 });
  }
}
