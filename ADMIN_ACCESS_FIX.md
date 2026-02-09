# Admin Access Fix Summary

## Issue
PLATFORM_ADMIN users were unable to see all pools and securitizations. They were filtered by ownership, limiting admin visibility to only their own resources.

## Changes Made

### 1. Pool Service (`packages/backend/src/services/pool.service.ts`)
- **`listPools()`**: Added `userRole` parameter. When `userRole === 'PLATFORM_ADMIN'`, skips `originatorId` filter to return all pools.
- **`getPoolById()`**: Added `userRole` parameter. PLATFORM_ADMIN can access any pool regardless of ownership.
- **`updatePool()`**: Added `userRole` parameter. PLATFORM_ADMIN can update any pool.
- **`uploadLoans()`**: Added `userRole` parameter. PLATFORM_ADMIN can upload loans to any pool.

### 2. Securitization Service (`packages/backend/src/services/securitization.service.ts`)
- **`listSecuritizations()`**: Added `userRole` parameter. When `userRole === 'PLATFORM_ADMIN'`, returns all securitizations without ownership filtering.
- **`getSecuritizationById()`**: Added `userRole` parameter. PLATFORM_ADMIN can access any securitization.
- **`updateSecuritizationStatus()`**: Added `userRole` parameter. PLATFORM_ADMIN can update any securitization.
- **`connectToMarketplace()`**: Added `userRole` parameter. PLATFORM_ADMIN can connect any securitization to marketplace.

### 3. API Routes
- **`pools.routes.ts`**: Updated all routes to pass `req.user?.role` to service methods.
- **`securitizations.routes.ts`**: Updated all routes to pass `req.user?.role` to service methods.

### 4. Repository Fix
- **`securitization.repository.ts`**: Removed `reserve` include from `findManyWithFilters()` to fix Prisma client error (reserve is optional and not needed for listing).

## Verification

✅ **Admin can see all pools**: 5 pools visible
- USS Discovery NCC-1031
- USS Excelsior NCC-2000
- USS Defiant NX-74205
- USS Voyager NCC-74656
- USS Enterprise NCC-1701

✅ **Admin can see all securitizations**: 2 securitizations visible
- Enterprise Securitization Alpha (USS Enterprise NCC-1701)
- Defiant Securitization Beta (USS Defiant NX-74205)

## Test Command
```bash
# Login as admin
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@multipool.com","password":"password123"}' \
  | jq -r '.tokens.accessToken')

# Get all pools
curl -X GET http://localhost:3001/api/v1/pools \
  -H "Authorization: Bearer $TOKEN"

# Get all securitizations
curl -X GET http://localhost:3001/api/v1/securitizations \
  -H "Authorization: Bearer $TOKEN"
```

## Demo Data
The seed script (`packages/backend/prisma/seed.ts`) already includes:
- 5 pools with Star Trek ship names
- 2 securitizations
- 25 loans across the pools
- Multiple users with different roles

All data is accessible to PLATFORM_ADMIN users.
