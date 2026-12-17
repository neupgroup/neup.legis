import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

type RouteContext = { params: Promise<{ slug: string }> };

// Convert a document name to its lowercase route slug.
function slugifyDocumentName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Update a document only when it belongs to the authenticated active profile.
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const requestedProfile = new URL(request.url).searchParams.get('profile');
    const accountContext = await resolveProfileAccount(requestedProfile, getAuthTokenFromRequest(request));
    if (!accountContext.success) return NextResponse.json({ success: false, error: { code: accountContext.code, description: accountContext.description } }, { status: accountContext.status });

    const { slug: routeSlug } = await params;
    const separatorIndex = routeSlug.lastIndexOf('--');
    if (separatorIndex < 0) return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    const slug = routeSlug.slice(0, separatorIndex);
    const id = routeSlug.slice(separatorIndex + 2);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    }
    const body = await request.json().catch(() => null);
    const allowedStatus = ['active', 'pending', 'trashed', 'deleted'];
    const hasStatus = body && typeof body.status === 'string' && allowedStatus.includes(body.status);
    const hasDate = body && (body.date === null || typeof body.date === 'string') && (body.date === null || /^\d{4}-\d{2}-\d{2}$/.test(body.date));
    if (!body || (!hasStatus && !hasDate)) {
      return NextResponse.json({ success: false, error: { code: 'invalid_document_update', description: 'Enter a valid date or document status.' } }, { status: 400 });
    }
    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || document.createdBy !== accountContext.accountId || slugifyDocumentName(document.name) !== slug) {
      return NextResponse.json({ success: false, error: { code: 'document_not_found', description: 'Document not found.' } }, { status: 404 });
    }
    const updated = await prisma.document.update({ where: { id }, data: {
      ...(hasStatus ? { status: body.status } : {}),
      ...(hasDate ? { date: body.date ? new Date(`${body.date}T00:00:00.000Z`) : null } : {}),
    } });
    return NextResponse.json({ success: true, result: { slug: `${slugifyDocumentName(updated.name)}--${updated.id}`, status: updated.status, date: updated.date } });
  } catch (error) {
    console.error('Error updating bridge document:', error);
    return NextResponse.json({ success: false, error: { code: 'document_update_failed', description: 'Could not update this document.' } }, { status: 500 });
  }
}
