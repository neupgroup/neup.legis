import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

// List non-deleted documents for the native app library.
export async function GET() {
  try {
    const documents = await prisma.document.findMany({ orderBy: { createdOn: 'desc' } });
    return NextResponse.json({ success: true, result: documents });
  } catch (error) {
    console.error('Error listing bridge documents:', error);
    return NextResponse.json({ success: false, error: { code: 'documents_unavailable', description: 'Documents are temporarily unavailable.' } }, { status: 500 });
  }
}
