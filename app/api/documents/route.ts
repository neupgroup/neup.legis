import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { z } from 'zod';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

const createDocumentSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(256),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date').optional().nullable(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Invalid time').optional().nullable(),
    url: z.string().min(1).max(256),
    createdBy: z.string().trim().min(1).default('system'),
    details: z.unknown().optional(),
    meta: z.unknown().optional(),
    profile: z.string().optional().nullable(),
});

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const validatedData = createDocumentSchema.parse(body);
        const accountContext = await resolveProfileAccount(validatedData.profile, getAuthTokenFromRequest(request));
        if (!accountContext.success) return NextResponse.json({ success: false, message: accountContext.description }, { status: accountContext.status });

        const document = await prisma.document.create({
            data: {
                name: validatedData.name,
                date: validatedData.date ? new Date(`${validatedData.date}T00:00:00.000Z`) : null,
                time: validatedData.time ? new Date(`1970-01-01T${validatedData.time.length === 5 ? `${validatedData.time}:00` : validatedData.time}Z`) : null,
                url: validatedData.url,
                creationMethod: 'uploaded',
                createdBy: accountContext.accountId,
                details: (validatedData.details ?? validatedData.meta ?? null) as any,
                status: 'active',
            },
        });

        return NextResponse.json({
            success: true,
            message: 'Document saved successfully',
            data: document,
        });

    } catch (error) {
        console.error('SERVER ERROR saving document:', error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { success: false, message: 'Validation error', errors: error.errors },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { success: false, message: error instanceof Error ? error.message : 'Unknown server error' },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    try {
        const profileId = new URL(request.url).searchParams.get('profile');
        const accountContext = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
        if (!accountContext.success) return NextResponse.json({ success: false, message: accountContext.description }, { status: accountContext.status });
        const documents = await prisma.document.findMany({
            where: { createdBy: accountContext.accountId },
            orderBy: { createdOn: 'desc' },
        });

        return NextResponse.json({
            success: true,
            data: documents,
        });
    } catch (error) {
        console.error('Error fetching documents:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to fetch documents' },
            { status: 500 }
        );
    }
}
