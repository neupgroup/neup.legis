import { NextRequest, NextResponse } from 'next/server';
import { testConnection, query } from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        // Test basic connection
        const isConnected = await testConnection();

        if (!isConnected) {
            return NextResponse.json(
                { success: false, message: 'Failed to connect to database' },
                { status: 500 }
            );
        }

        // Get database version and current time
        const versionResult = await query('SELECT version()');
        const timeResult = await query('SELECT NOW() as current_time');

        // Try to get table count
        const tableCountResult = await query(`
      SELECT COUNT(*) as table_count 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);

        return NextResponse.json({
            success: true,
            message: 'Database connection successful',
            data: {
                connected: true,
                currentTime: timeResult.rows[0]?.current_time,
                version: versionResult.rows[0]?.version,
                tableCount: tableCountResult.rows[0]?.table_count,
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
