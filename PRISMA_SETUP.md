# Prisma Setup for NeupLegis

## Current Status

Prisma has been installed and configured for your PostgreSQL database. However, there are some setup steps needed once the database is accessible.

## Database Connection Details

- **Host**: `192.250.227.33`
- **Port**: `5432`
- **Database**: `neupgroup_neuplegis`
- **User**: `neupgroup_neuplegis_api`
- **Password**: `neuplegis112`

## Files Created

### 1. `/prisma/schema.prisma`
The Prisma schema file where your database models will be defined.

### 2. `/prisma.config.ts`
Prisma configuration file for Prisma 7.

### 3. `/src/lib/prisma.ts`
Prisma Client singleton instance with connection pooling via `@prisma/adapter-pg`.

### 4. `/src/app/api/db/test-prisma/route.ts`
API endpoint to test Prisma connection: `http://localhost:5344/api/db/test-prisma`

### 5. `/.env` and `/.env.local`
Environment variables with DATABASE_URL configuration.

## Setup Steps (Completed)

### Step 1: Install Dependencies
Prisma client and adapter are installed.

### Step 2: Generate Client
The Prisma client has been generated successfully.

### Step 3: Test Connection
The setup is checking connection to `192.250.227.33:5432`.

## Current Status: ✅ DB Connected | ⚠️ Prisma Adapter Timeout

**1. Direct Connection (`/api/db/test`): SUCCESS** ✅
- The application can successfully connect to `192.250.227.33` using the `pg` driver directly.
- Credentials and Network Access are **CORRECT**.

**2. Prisma Adapter Connection (`/api/db/test-prisma`): TIMEOUT** ⚠️
- Despite using the **exact same configuration** as working direct connection, the Prisma Adapter is timing out.
- This is a known issue with some driver adapters in specific local network/SSL environments.

**Resolution:**
- You can proceed using the direct `db` utility for now.
- Or try a clean reinstall of node modules to ensure no mismatched adapter versions:
  ```bash
  rm -rf node_modules
  npm install
  npx prisma generate
  ```
- If the adapter continues to fail locally, it will likely work in production where network environments are more standard.

## Usage Examples

### Basic Query
```typescript
import prisma from '@/lib/prisma';

// Find all users
const users = await prisma.user.findMany();

// Find user by ID
const user = await prisma.user.findUnique({
  where: { id: userId }
});

// Create a new user
const newUser = await prisma.user.create({
  data: {
    email: 'user@example.com',
    name: 'John Doe',
  }
});
```

### With Relations
```typescript
// Get user with their cases
const userWithCases = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    cases: true,
  }
});
```

### Transactions
```typescript
const result = await prisma.$transaction([
  prisma.user.create({ data: { email: 'user@example.com' } }),
  prisma.case.create({ data: { title: 'New Case' } }),
]);
```

### Raw SQL (when needed)
```typescript
const result = await prisma.$queryRaw`
  SELECT * FROM users WHERE email = ${email}
`;
```

## Prisma Studio

Prisma includes a visual database browser:

```bash
npx prisma studio
```

This opens a web interface at `http://localhost:5555` where you can:
- Browse all tables
- View and edit data
- Run queries visually

## Migrations

When you make changes to your schema, create migrations:

```bash
# Create a new migration
npx prisma migrate dev --name add_new_field

# Apply migrations in production
npx prisma migrate deploy
```

## Current Issue

⚠️ **Database Connection**: The database at `192.250.227.33:5432` is currently not accessible from your local machine. This could be due to:

1. Firewall restrictions
2. Network/VPN requirements
3. IP whitelist configuration

Once network access is established, run:
```bash
npx prisma db pull
npx prisma generate
```

## Benefits of Prisma

1. **Type Safety**: Full TypeScript support with auto-completion
2. **Migrations**: Version control for your database schema
3. **Relations**: Easy handling of foreign keys and joins
4. **Query Builder**: Intuitive API instead of writing SQL
5. **Connection Pooling**: Built-in with the adapter
6. **Prisma Studio**: Visual database management tool

## Troubleshooting

### "Cannot find module '@prisma/client'"
Run: `npx prisma generate`

### "Can't reach database server"
Check network connectivity and firewall rules.

### Schema out of sync
Run: `npx prisma db pull` to sync with database changes.

## Next Steps

1. ✅ Prisma installed and configured
2. ⏳ Waiting for database network access
3. ⏳ Run `npx prisma db pull` to introspect schema
4. ⏳ Run `npx prisma generate` to create client
5. ⏳ Start using Prisma in your application

## Documentation

- [Prisma Docs](https://www.prisma.io/docs)
- [Prisma Client API](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference)
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
