import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

export async function GET(request: NextRequest) {
    try {
        const result = await prisma.$queryRaw`
            SELECT version() as version, NOW() as current_time
        `;

        const tableCount = await prisma.$queryRaw`
            SELECT COUNT(*) as table_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `;

        return NextResponse.json({
            success: true,
            message: 'Database connection successful',
            data: {
                connected: true,
                currentTime: (result as any[])[0]?.current_time,
                version: (result as any[])[0]?.version,
                tableCount: (tableCount as any[])[0]?.table_count,
            },
        });
    } catch (error) {
        console.error('Database connection error:', error);
        return NextResponse.json(
            {
                success: false,
                message: 'Database connection error',
                error: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}
