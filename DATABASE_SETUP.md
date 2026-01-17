# PostgreSQL Database Connection Setup

## Database Configuration

The application is configured to connect to a PostgreSQL database with the following credentials:

- **Host**: `3.7.23.153`
- **Port**: `5432`
- **Database**: `neuplegis`
- **User**: `neuplegis_api`
- **Password**: `neuplegis112`

## Files Created

### 1. `/src/lib/db.ts`
Main database connection utility with the following features:
- **Connection pooling** for efficient database connections
- **Query helper functions** for easy database operations
- **Transaction support** via `getClient()`
- **Connection testing** via `testConnection()`
- **Environment variable support** for flexible configuration

### 2. `/src/app/api/db/test/route.ts`
API endpoint to test database connection:
- URL: `http://localhost:5344/api/db/test`
- Returns connection status, database version, and table count

### 3. `/.env.local`
Environment variables for database configuration (can be customized)

## Usage Examples

### Basic Query
```typescript
import { query } from '@/lib/db';

// Simple query
const result = await query('SELECT * FROM users WHERE id = $1', [userId]);
console.log(result.rows);
```

### With TypeScript Types
```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

const result = await query<User>('SELECT * FROM users');
const users: User[] = result.rows;
```

### Transactions
```typescript
import { getClient } from '@/lib/db';

const client = await getClient();
try {
  await client.query('BEGIN');
  await client.query('INSERT INTO users (name) VALUES ($1)', ['John']);
  await client.query('INSERT INTO logs (action) VALUES ($1)', ['user_created']);
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
}
```

## Current Status: Connection Timeout ⚠️

The database connection is currently **failing with a timeout error**:

```
Error: Connection terminated due to connection timeout
```

### Possible Causes:

1. **Firewall Restrictions**
   - The PostgreSQL server at `3.7.23.153` may have firewall rules blocking external connections
   - Port 5432 might not be open to your IP address

2. **Network Configuration**
   - The server might only accept connections from specific IP addresses or networks
   - Check if you need to be on a VPN or specific network to access the database

3. **PostgreSQL Configuration**
   - The `pg_hba.conf` file on the server might not allow remote connections
   - The PostgreSQL server might only be listening on localhost

4. **Server Status**
   - The database server might be down or unreachable
   - The IP address might have changed

### Troubleshooting Steps:

1. **Check if the server is reachable:**
   ```bash
   ping 3.7.23.153
   ```

2. **Check if port 5432 is open:**
   ```bash
   nc -zv 3.7.23.153 5432
   # or
   telnet 3.7.23.153 5432
   ```

3. **Verify your IP is whitelisted:**
   - Contact your database administrator
   - Add your IP to the firewall/security group rules

4. **Try with SSL enabled:**
   - Update `.env.local`: `DB_SSL=true`
   - Restart the dev server

5. **Check PostgreSQL server logs:**
   - Look for connection attempts and rejection reasons

## Environment Variables

You can override the default database configuration by setting these environment variables in `.env.local`:

```env
DB_HOST=3.7.23.153
DB_PORT=5432
DB_NAME=neuplegis
DB_USER=neuplegis_api
DB_PASSWORD=neuplegis112
DB_SSL=false  # Set to 'true' if SSL is required
```

## Testing the Connection

Run the test script:
```bash
npx tsx test-db.ts
```

Or visit the API endpoint:
```
http://localhost:5344/api/db/test
```

## Next Steps

Once the connection issue is resolved (firewall/network access granted), the database connection will work automatically. No code changes are needed - just ensure your IP address has access to the PostgreSQL server.
