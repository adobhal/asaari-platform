# Role Verification Checklist

## Quick Start

To verify all logins and role interoperability:

```bash
# 1. Start Docker
docker-compose up -d

# 2. Seed database
cd packages/backend
pnpm prisma db seed

# 3. Start backend (if not running)
pnpm dev

# 4. Test logins
cd ../..
./test-logins.sh

# 5. Run integration tests
cd packages/backend
pnpm test --run src/api/__tests__/
```

## Manual Login Verification

Test each role manually:

### PLATFORM_ADMIN
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@multipool.com","password":"password123"}'
```
**Expected**: 200 OK with tokens and role "PLATFORM_ADMIN"

### POOL_MANAGER
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@multipool.com","password":"password123"}'
```
**Expected**: 200 OK with role "POOL_MANAGER"

### ORIGINATOR
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"originator@multipool.com","password":"password123"}'
```
**Expected**: 200 OK with role "ORIGINATOR"

### FUND_MANAGER
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"fundmanager@multipool.com","password":"password123"}'
```
**Expected**: 200 OK with role "FUND_MANAGER"

### INVESTOR
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"investor@multipool.com","password":"password123"}'
```
**Expected**: 200 OK with role "INVESTOR"

## Role Permission Verification

### Test 1: PLATFORM_ADMIN Can Access Everything
```bash
# Login as admin
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@multipool.com","password":"password123"}' | jq -r '.tokens.accessToken')

# Try to create pool (should succeed)
curl -X POST http://localhost:3001/api/v1/pools \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin Test Pool","description":"Test"}'
```
**Expected**: 201 Created

### Test 2: INVESTOR Cannot Create Pool
```bash
# Login as investor
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"investor@multipool.com","password":"password123"}' | jq -r '.tokens.accessToken')

# Try to create pool (should fail)
curl -X POST http://localhost:3001/api/v1/pools \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Investor Test Pool","description":"Test"}'
```
**Expected**: 403 Forbidden - "Insufficient permissions"

### Test 3: POOL_MANAGER Can Only Update Own Pools
```bash
# Login as manager
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@multipool.com","password":"password123"}' | jq -r '.tokens.accessToken')

# Get pool ID (from seed data, Pool 1)
POOL_ID="<pool-id-from-seed>"

# Try to update own pool (should succeed)
curl -X PUT http://localhost:3001/api/v1/pools/$POOL_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Pool Name"}'
```
**Expected**: 200 OK

### Test 4: INVESTOR Can View Marketplace Pools
```bash
# Login as investor
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"investor@multipool.com","password":"password123"}' | jq -r '.tokens.accessToken')

# List marketplace pools
curl http://localhost:3001/api/v1/pools?marketplace=true \
  -H "Authorization: Bearer $TOKEN"
```
**Expected**: 200 OK with marketplace pools

### Test 5: INVESTOR Cannot View Private Pools
```bash
# Login as investor
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"investor@multipool.com","password":"password123"}' | jq -r '.tokens.accessToken')

# Try to view private pool (Pool 2 is DRAFT, not marketplace visible)
POOL_ID="<pool-2-id-from-seed>"
curl http://localhost:3001/api/v1/pools/$POOL_ID \
  -H "Authorization: Bearer $TOKEN"
```
**Expected**: 404 Not Found (pool hidden from non-owners)

## Interoperability Scenarios

### Scenario 1: Complete Subscription Flow
1. ✅ POOL_MANAGER creates pool
2. ✅ POOL_MANAGER adds loans
3. ✅ POOL_MANAGER creates securitization
4. ✅ POOL_MANAGER connects to marketplace
5. ✅ POOL_MANAGER adds INVESTOR to whitelist
6. ✅ INVESTOR views marketplace securitization
7. ✅ INVESTOR subscribes to tranche
8. ✅ INVESTOR confirms payment
9. ✅ Verify tranche funding updated

### Scenario 2: Cross-Role Authorization
1. ✅ POOL_MANAGER creates pool
2. ❌ ORIGINATOR tries to update → Should fail (403)
3. ✅ ORIGINATOR creates own pool → Should succeed
4. ❌ POOL_MANAGER tries to update ORIGINATOR's pool → Should fail (403)

### Scenario 3: Marketplace Visibility
1. ✅ POOL_MANAGER creates private pool
2. ❌ INVESTOR tries to view → Should fail (404)
3. ✅ POOL_MANAGER makes pool marketplace visible
4. ✅ INVESTOR can now view → Should succeed (200)

## Test Results Checklist

- [ ] All 5 roles can login successfully
- [ ] PLATFORM_ADMIN has full access
- [ ] POOL_MANAGER can manage own pools
- [ ] ORIGINATOR can manage own pools
- [ ] INVESTOR cannot create pools
- [ ] INVESTOR cannot update pools
- [ ] INVESTOR can view marketplace pools
- [ ] INVESTOR cannot view private pools
- [ ] Users can only update own resources
- [ ] Whitelist management restricted to pool owners
- [ ] Subscription isolation works (users see only own subscriptions)
- [ ] Payment confirmation restricted to subscription owner

## Files Created

✅ `packages/backend/src/api/__tests__/auth.integration.test.ts`
✅ `packages/backend/src/api/__tests__/rbac.integration.test.ts`
✅ `packages/backend/src/api/__tests__/end-to-end-role-test.test.ts`
✅ `packages/backend/src/api/__tests__/role-permissions.test.ts` (PASSING)
✅ `packages/backend/src/api/__tests__/login-all-roles.test.ts`
✅ `test-logins.sh` - Automated login test script
✅ `ROLE_INTEROPERABILITY_TEST.md` - Detailed test plan
✅ `ROLE_TEST_SUMMARY.md` - Test summary
✅ `VERIFY_ROLES.md` - This file

## Next Steps

1. **Start Docker and Database**
2. **Seed Database**: `pnpm prisma db seed`
3. **Run Tests**: `pnpm test --run src/api/__tests__/`
4. **Run Login Script**: `./test-logins.sh`
5. **Review Results** and fix any issues

## Troubleshooting

### Database Connection Error
- Ensure Docker Desktop is running
- Check `docker ps` shows PostgreSQL container
- Verify `DATABASE_URL` in `.env`

### Test Failures
- Check database is seeded
- Verify test users exist
- Review error messages in test output

### Port Conflicts
- Backend should run on port 3001
- Check if port is already in use
- Update `BASE_URL` if needed
