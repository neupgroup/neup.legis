import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@neup/core/database/prisma';
import { logger } from '@neup/logica/logger';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

const updateDocumentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => {
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date;
  }).nullable().optional(),
  status: z.enum(['active', 'pending', 'trashed', 'deleted']).optional(),
}).refine((data) => data.date !== undefined || data.status !== undefined);

// Converts a document name to the lowercase URL slug format.
function slugifyDocumentName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Updates the date and status only when the supplied slug matches the UUID-selected row.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug: routeSlug } = await params;
    const profileId = new URL(request.url).searchParams.get('profile');
    const accountContext = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
    if (!accountContext.success) return NextResponse.json({ success: false, message: accountContext.description }, { status: accountContext.status });
    const separatorIndex = routeSlug.lastIndexOf('--');
    if (separatorIndex < 0) return NextResponse.json({ success: false, message: 'Document not found.' }, { status: 404 });

    const slug = routeSlug.slice(0, separatorIndex);
    const id = routeSlug.slice(separatorIndex + 2);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ success: false, message: 'Document not found.' }, { status: 404 });
    }

    const body = updateDocumentSchema.safeParse(await request.json());
    if (!body.success) return NextResponse.json({ success: false, message: 'Enter a valid date or status.' }, { status: 400 });

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document || document.createdBy !== accountContext.accountId || slugifyDocumentName(document.name) !== slug) {
      return NextResponse.json({ success: false, message: 'Document not found.' }, { status: 404 });
    }

    const updatedDocument = await prisma.document.update({
      where: { id },
      data: {
        ...(body.data.date !== undefined && { date: body.data.date ? new Date(`${body.data.date}T00:00:00.000Z`) : null }),
        ...(body.data.status !== undefined && { status: body.data.status }),
      },
    });

    return NextResponse.json({
      success: true,
      result: {
        slug: `${slugifyDocumentName(updatedDocument.name)}--${updatedDocument.id}`,
        date: updatedDocument.date,
        status: updatedDocument.status,
      },
    });
  } catch (error) {
    try {
      await logger
        .data({ source: 'app/api/documents/[slug]/route.ts:PATCH', error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : String(error) })
        .type('database')
        .log();
    } catch (loggingError) {
      console.error('Could not send the document update error to the shared logger.', loggingError);
    }
    return NextResponse.json({ success: false, message: 'Something went wrong. Please try again later.' }, { status: 500 });
  }
}
