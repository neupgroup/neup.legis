import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { z } from 'zod';

const createDocumentSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    date: z.string().or(z.date()),
    url: z.string().url('Invalid URL'),
    uploadedBy: z.string().default('user-id-placeholder'),
    meta: z.any(),
});

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const validatedData = createDocumentSchema.parse(body);

        const document = await prisma.document.create({
            data: {
                name: validatedData.name,
                date: new Date(validatedData.date),
                url: validatedData.url,
                uploadedBy: validatedData.uploadedBy,
                meta: validatedData.meta || [],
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

export async function GET() {
    try {
        const documents = await prisma.document.findMany({
            orderBy: { uploadedOn: 'desc' },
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
