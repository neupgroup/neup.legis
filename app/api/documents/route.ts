import { NextRequest, NextResponse } from 'next/server';
import { Mapper } from '@neupgroup/mapper';
import { z } from 'zod';

// Schema for input validation
const createDocumentSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    date: z.string().or(z.date()), // Accept string ISO or date object
    url: z.string().url('Invalid URL'),
    uploadedBy: z.string().default('user-id-placeholder'), // User ID placeholder
    meta: z.any(),
});

export async function POST(request: NextRequest) {
    try {
        await Mapper.discover();
        const body = await request.json();

        // Validate input
        const validatedData = createDocumentSchema.parse(body);

        // Create document in database
        const document = await Mapper.add('Document', {
            name: validatedData.name,
            date: new Date(validatedData.date),
            url: validatedData.url,
            uploadedBy: validatedData.uploadedBy,
            meta: validatedData.meta || [], // User requested fallback to []
            uploadedOn: new Date(), // Prisma likely handled this default, we might need to add it explicitly
        });

        return NextResponse.json({
            success: true,
            message: 'Document saved successfully',
            data: document,
        });

    } catch (error) {
        console.error('SERVER ERROR saving document:', error); // Improved logging

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { success: false, message: 'Validation error', errors: error.errors },
                { status: 400 }
            );
        }

        // Return the actual error message for debugging
        return NextResponse.json(
            { success: false, message: error instanceof Error ? error.message : 'Unknown server error' },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        await Mapper.discover();
        const documents: any[] = await Mapper.base('Document').select().get();

        // Manual sort since orderBy might not be available in Mapper yet
        documents.sort((a, b) => new Date(b.uploadedOn).getTime() - new Date(a.uploadedOn).getTime());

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
