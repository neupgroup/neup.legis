import { Pool, PoolClient, QueryResult } from 'pg';

// Database configuration
export const dbConfig = {
    host: process.env.DB_HOST || '192.250.227.33',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'neupgroup_neuplegis',
    user: process.env.DB_USER || 'neupgroup_neuplegis_api',
    password: process.env.DB_PASSWORD || 'neuplegis112',
    // SSL configuration
    ssl: process.env.DB_SSL === 'false' ? { rejectUnauthorized: false } : false,
    // Connection pool settings
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 20000, // Return an error after 20 seconds if connection could not be established
};

console.log('DB Config:', {
    ...dbConfig,
    password: '***',
    ssl: dbConfig.ssl
});

// Create a connection pool
let pool: Pool | null = null;

/**
 * Get or create the PostgreSQL connection pool
 */
export function getPool(): Pool {
    if (!pool) {
        pool = new Pool(dbConfig);

        // Handle pool errors
        pool.on('error', (err) => {
            console.error('Unexpected error on idle PostgreSQL client', err);
            process.exit(-1);
        });

        console.log('PostgreSQL connection pool created');
    }

    return pool;
}

/**
 * Execute a query using the connection pool
 * @param text - SQL query string
 * @param params - Query parameters
 * @returns Query result
 */
export async function query<T = any>(
    text: string,
    params?: any[]
): Promise<QueryResult<T>> {
    const pool = getPool();
    const start = Date.now();

    try {
        const result = await pool.query<T>(text, params);
        const duration = Date.now() - start;
        console.log('Executed query', { text, duration, rows: result.rowCount });
        return result;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
}

/**
 * Get a client from the pool for transactions
 * Remember to release the client when done!
 */
export async function getClient(): Promise<PoolClient> {
    const pool = getPool();
    return await pool.connect();
}

/**
 * Test the database connection
 */
export async function testConnection(): Promise<boolean> {
    try {
        const result = await query('SELECT NOW() as current_time');
        console.log('Database connection successful:', result.rows[0]);
        return true;
    } catch (error) {
        console.error('Database connection failed:', error);
        return false;
    }
}

/**
 * Close the connection pool (useful for cleanup)
 */
export async function closePool(): Promise<void> {
    if (pool) {
        await pool.end();
        pool = null;
        console.log('PostgreSQL connection pool closed');
    }
}

// Export the pool instance for advanced usage
export { pool };
