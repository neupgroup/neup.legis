import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import type { Prisma } from '@/prisma/client';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';
import { z } from 'zod';

const createUploadedDocumentSchema = z.object({
  name: z.string().trim().min(1).max(256),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).optional().nullable(),
  url: z.string().min(1).max(256),
  details: z.unknown().optional(),
  profile: z.string().optional().nullable(),
});

// List non-deleted documents for the native app library.
export async function GET(request: NextRequest) {
  try {
    const profileId = new URL(request.url).searchParams.get('profile');
    const accountContext = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
    if (!accountContext.success) return NextResponse.json({ success: false, error: { code: accountContext.code, description: accountContext.description } }, { status: accountContext.status });
    const documents = await prisma.document.findMany({ where: { createdBy: accountContext.accountId }, orderBy: { createdOn: 'desc' } });
    return NextResponse.json({ success: true, result: documents });
  } catch (error) {
    console.error('Error listing bridge documents:', error);
    return NextResponse.json({ success: false, error: { code: 'documents_unavailable', description: 'Documents are temporarily unavailable.' } }, { status: 500 });
  }
}

// Register an uploaded document under the authenticated or selected profile.
export async function POST(request: NextRequest) {
  try {
    const parsed = createUploadedDocumentSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, error: { code: 'document_invalid', description: 'Check the uploaded document information and try again.' } }, { status: 400 });
    const profile = await resolveProfileAccount(parsed.data.profile, getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, error: { code: profile.code, description: profile.description } }, { status: profile.status });
    const document = await prisma.document.create({
      data: {
        name: parsed.data.name,
        date: parsed.data.date ? new Date(`${parsed.data.date}T00:00:00.000Z`) : null,
        time: parsed.data.time ? new Date(`1970-01-01T${parsed.data.time.length === 5 ? `${parsed.data.time}:00` : parsed.data.time}Z`) : null,
        url: parsed.data.url,
        creationMethod: 'uploaded',
        createdBy: profile.accountId,
        details: parsed.data.details as Prisma.InputJsonValue | undefined,
        status: 'active',
      },
    });
    return NextResponse.json({ success: true, result: { slug: `${document.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document'}--${document.id}` } }, { status: 201 });
  } catch (error) {
    console.error('Error registering bridge uploaded document:', error);
    return NextResponse.json({ success: false, error: { code: 'document_upload_save_failed', description: 'Could not save the uploaded document.' } }, { status: 500 });
  }
}
