# API Integration Tests

## Overview
This directory contains integration tests for API endpoints, focusing on authentication, authorization, and role-based access control.

## Test Files

### `auth.integration.test.ts`
Tests authentication flows for all user roles:
- Login for each role (PLATFORM_ADMIN, POOL_MANAGER, ORIGINATOR, FUND_MANAGER, INVESTOR)
- Token generation and verification
- Token refresh
- Failed login scenarios

**Requirements**: Database connection

### `rbac.integration.test.ts`
Tests role-based access control:
- Pool management permissions
- Securitization management permissions
- Subscription management permissions
- Whitelist management permissions
- Cross-role authorization checks

**Requirements**: Database connection

### `end-to-end-role-test.test.ts`
End-to-end workflow tests:
- Complete workflows across multiple roles
- Cross-role interoperability
- Business logic validation
- Multiple user scenarios

**Requirements**: Database connection

### `role-permissions.test.ts`
Documentation test that defines expected permissions matrix for each role.

**Requirements**: None (documentation only)

## Running Tests

### Prerequisites
1. Docker Desktop running
2. Database running and seeded:
   ```bash
   cd packages/backend
   pnpm prisma db seed
   ```
3. Environment variables set (`.env` file)

### Run All Integration Tests
```bash
cd packages/backend
pnpm test --run src/api/__tests__/
```

### Run Specific Test File
```bash
pnpm test --run src/api/__tests__/auth.integration.test.ts
```

### Run Tests with Coverage
```bash
pnpm test:coverage
```

## Test Data

Tests use seeded data from `prisma/seed.ts`:
- `admin@multipool.com` - PLATFORM_ADMIN
- `manager@multipool.com` - POOL_MANAGER
- `originator@multipool.com` - ORIGINATOR
- `fundmanager@multipool.com` - FUND_MANAGER
- `investor@multipool.com` - INVESTOR

All test users have password: `password123`

## Test Isolation

Each test file:
1. Creates test users in `beforeAll`
2. Cleans up test data in `afterAll`
3. Uses unique email prefixes to avoid conflicts

## Known Limitations

1. **Database Required**: All integration tests require PostgreSQL
2. **Sequential Execution**: Some tests may need to run sequentially to avoid conflicts
3. **Cleanup**: Tests should clean up after themselves, but manual cleanup may be needed if tests fail

## Troubleshooting

### Database Connection Error
```
Can't reach database server at `localhost:5432`
```
**Solution**: Start Docker Desktop and ensure PostgreSQL container is running

### Test Failures
1. Check database is seeded: `pnpm prisma db seed`
2. Verify test users exist in database
3. Check for conflicting test data
4. Review test logs for specific error messages

### Port Conflicts
If port 3001 is in use, update `BASE_URL` in test files or set `API_URL` environment variable.
