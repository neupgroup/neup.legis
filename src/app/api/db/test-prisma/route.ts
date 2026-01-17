import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
    try {
        // Test the connection by running a simple query
        const result = await prisma.$queryRaw`SELECT NOW() as current_time, version()`;

        // Get all table names from the database
        const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename 
      FROM pg_catalog.pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `;

        return NextResponse.json({
            success: true,
            message: 'Prisma database connection successful',
            data: {
                connected: true,
                currentTime: result,
                tables: tables.map(t => t.tablename),
                tableCount: tables.length,
            },
        });
    } catch (error) {
        console.error('Prisma database connection error:', error);
        return NextResponse.json(
            {
                success: false,
                message: 'Prisma database connection error',
                error: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    } finally {
        await prisma.$disconnect();
    }
}
