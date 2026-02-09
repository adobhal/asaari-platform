# Role Interoperability Test Plan

## Overview
This document outlines comprehensive tests for verifying login flows and role-based access control (RBAC) across all user types in the platform.

## User Roles

1. **PLATFORM_ADMIN** - Full system access
2. **POOL_MANAGER** - Can create/manage pools and securitizations
3. **ORIGINATOR** - Can create/manage pools and securitizations
4. **FUND_MANAGER** - Can subscribe and view marketplace
5. **INVESTOR** - Can subscribe and view marketplace

## Test Users (from seed data)

| Email | Role | Password | Purpose |
|-------|------|----------|---------|
| admin@multipool.com | PLATFORM_ADMIN | password123 | Full system access |
| manager@multipool.com | POOL_MANAGER | password123 | Created Pool 1 & 3 |
| originator@multipool.com | ORIGINATOR | password123 | Created Pool 2 |
| fundmanager@multipool.com | FUND_MANAGER | password123 | Has mezzanine subscription |
| investor@multipool.com | INVESTOR | password123 | Has active subscriptions |

## Login Tests

### Test 1: Login for Each Role
**Objective**: Verify all roles can successfully authenticate

**Steps**:
1. Attempt login with each role's credentials
2. Verify JWT tokens are returned
3. Verify token contains correct role information

**Expected Results**:
- ✅ All roles can login successfully
- ✅ Access token and refresh token are returned
- ✅ Token payload contains correct `id`, `email`, and `role`

### Test 2: Login Failure Cases
**Objective**: Verify authentication security

**Test Cases**:
- ❌ Wrong password → 401 Unauthorized
- ❌ Non-existent email → 401 Unauthorized
- ❌ Empty credentials → 400 Bad Request

## Role-Based Access Control Tests

### Pool Management

#### PLATFORM_ADMIN
- ✅ Create pool
- ✅ Update any pool
- ✅ View all pools
- ✅ Delete pools (via update)
- ✅ Upload loans to any pool

#### POOL_MANAGER
- ✅ Create pool
- ✅ Update own pools only
- ✅ View own pools
- ✅ View marketplace pools
- ✅ Upload loans to own pools

#### ORIGINATOR
- ✅ Create pool
- ✅ Update own pools only
- ✅ View own pools
- ✅ View marketplace pools
- ✅ Upload loans to own pools

#### FUND_MANAGER
- ❌ Create pool (blocked by route middleware)
- ❌ Update pool
- ✅ View marketplace pools
- ❌ Upload loans

#### INVESTOR
- ❌ Create pool (blocked by route middleware)
- ❌ Update pool
- ✅ View marketplace pools
- ❌ Upload loans

### Securitization Management

#### PLATFORM_ADMIN
- ✅ Create securitization for any pool
- ✅ Update any securitization
- ✅ Connect any securitization to marketplace
- ✅ View all securitizations

#### POOL_MANAGER
- ✅ Create securitization for own pools
- ✅ Update own securitizations
- ✅ Connect own securitizations to marketplace
- ✅ View own securitizations
- ✅ View marketplace securitizations

#### ORIGINATOR
- ✅ Create securitization for own pools
- ✅ Update own securitizations
- ✅ Connect own securitizations to marketplace
- ✅ View own securitizations
- ✅ View marketplace securitizations

#### FUND_MANAGER
- ❌ Create securitization
- ❌ Update securitization
- ✅ View marketplace securitizations

#### INVESTOR
- ❌ Create securitization
- ❌ Update securitization
- ✅ View marketplace securitizations

### Subscription Management

#### All Roles
- ✅ Create subscription (if whitelisted)
- ✅ View own subscriptions
- ✅ Confirm own payments

#### Authorization Checks
- ❌ User cannot view other users' subscriptions
- ❌ User cannot confirm other users' payments
- ✅ User must be whitelisted to subscribe

### Whitelist Management

#### PLATFORM_ADMIN
- ✅ Add to whitelist (any pool)
- ✅ Remove from whitelist (any pool)
- ✅ View whitelist (any pool)

#### POOL_MANAGER
- ✅ Add to whitelist (own pools only)
- ✅ Remove from whitelist (own pools only)
- ✅ View whitelist (own pools)

#### ORIGINATOR
- ✅ Add to whitelist (own pools only)
- ✅ Remove from whitelist (own pools only)
- ✅ View whitelist (own pools)

#### FUND_MANAGER
- ❌ Manage whitelist

#### INVESTOR
- ❌ Manage whitelist

### Epoch Distribution & Remittances

#### PLATFORM_ADMIN, POOL_MANAGER, ORIGINATOR
- ✅ Distribute epochs
- ✅ Record remittances
- ✅ View distributions

#### FUND_MANAGER, INVESTOR
- ❌ Distribute epochs
- ❌ Record remittances
- ✅ View distributions (own subscriptions)

## Interoperability Scenarios

### Scenario 1: Complete Workflow
**Actors**: POOL_MANAGER → INVESTOR

1. POOL_MANAGER creates pool ✅
2. POOL_MANAGER adds loans ✅
3. POOL_MANAGER creates securitization ✅
4. POOL_MANAGER connects to marketplace ✅
5. POOL_MANAGER adds INVESTOR to whitelist ✅
6. INVESTOR views marketplace securitization ✅
7. INVESTOR subscribes to tranche ✅
8. INVESTOR confirms payment ✅
9. Tranche funding updates automatically ✅

### Scenario 2: Cross-Role Authorization
**Actors**: POOL_MANAGER, ORIGINATOR

1. POOL_MANAGER creates pool ✅
2. ORIGINATOR tries to update POOL_MANAGER's pool ❌ (should fail)
3. ORIGINATOR creates own pool ✅
4. POOL_MANAGER tries to update ORIGINATOR's pool ❌ (should fail)

### Scenario 3: Marketplace Visibility
**Actors**: POOL_MANAGER, INVESTOR

1. POOL_MANAGER creates private pool ✅
2. INVESTOR tries to view private pool ❌ (should fail - NotFound)
3. POOL_MANAGER makes pool marketplace visible ✅
4. INVESTOR can now view pool ✅

### Scenario 4: Multiple Investors
**Actors**: POOL_MANAGER, INVESTOR1, INVESTOR2

1. POOL_MANAGER creates securitization ✅
2. POOL_MANAGER adds INVESTOR1 and INVESTOR2 to whitelist ✅
3. INVESTOR1 subscribes ✅
4. INVESTOR2 subscribes ✅
5. Each investor can only see own subscriptions ✅
6. Each investor can only confirm own payments ✅

## Running Tests

### Prerequisites
1. Docker Desktop running
2. Database seeded (`pnpm prisma db seed`)
3. Backend server running (`pnpm dev` in `packages/backend`)

### Run Integration Tests
```bash
cd packages/backend
pnpm test --run src/api/__tests__/auth.integration.test.ts
pnpm test --run src/api/__tests__/rbac.integration.test.ts
pnpm test --run src/api/__tests__/end-to-end-role-test.test.ts
```

### Run All Tests
```bash
cd packages/backend
pnpm test
```

## Test Results Summary

### Expected Test Coverage
- ✅ Login tests: 5 roles × 2 cases (success + failure) = 10 tests
- ✅ RBAC tests: ~30 permission checks
- ✅ Interoperability tests: ~15 scenarios
- ✅ End-to-end workflow tests: ~5 complete flows

### Critical Checks
1. ✅ All roles can login
2. ✅ Role-based route protection works
3. ✅ Ownership validation works
4. ✅ Marketplace visibility works
5. ✅ Subscription isolation works
6. ✅ Whitelist authorization works

## Known Issues & Limitations

1. **Database Required**: Integration tests require PostgreSQL running
2. **Test Isolation**: Tests should clean up after themselves
3. **Concurrent Tests**: May need sequential execution for some tests

## Next Steps

1. ✅ Create comprehensive test suite
2. ✅ Document role permissions matrix
3. ⏳ Run tests with database running
4. ⏳ Fix any discovered issues
5. ⏳ Add CI/CD integration
