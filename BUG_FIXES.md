# Critical Bug Fixes Required

## Priority 1: Must Fix Before Production

### 1. Race Condition in Subscription Funding

**File:** `packages/backend/src/services/subscription.service.ts`

**Current Code (Line 167-176):**
```typescript
const newFunded = Number(tranche.funded) + Number(payment.amount);
const isFullyFunded = newFunded >= Number(tranche.capital);

await tx.tranche.update({
  where: { id: tranche.id },
  data: {
    funded: newFunded,
    isFullyFunded,
  },
});
```

**Fixed Code:**
```typescript
// Use atomic increment to prevent race conditions
const updatedTranche = await tx.tranche.update({
  where: { id: tranche.id },
  data: {
    funded: { increment: payment.amount },
  },
});

const isFullyFunded = Number(updatedTranche.funded) >= Number(updatedTranche.capital);

if (isFullyFunded) {
  await tx.tranche.update({
    where: { id: tranche.id },
    data: { isFullyFunded: true },
  });
}
```

---

### 2. Decimal Precision Handling

**File:** Multiple files using `Number()` conversion

**Create utility file:** `packages/backend/src/utils/decimal.ts`
```typescript
import { Decimal } from '@prisma/client/runtime/library';

export function toNumber(value: Decimal | string | number): number {
  if (value instanceof Decimal) {
    return value.toNumber();
  }
  return Number(value);
}

export function addDecimals(a: Decimal | number, b: Decimal | number): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.plus(decB);
}

export function subtractDecimals(a: Decimal | number, b: Decimal | number): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.minus(decB);
}

export function compareDecimals(a: Decimal | number, b: Decimal | number): number {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.comparedTo(decB);
}
```

**Update subscription.service.ts:**
```typescript
import { addDecimals, compareDecimals, toNumber } from '../utils/decimal.js';

// Replace Number() conversions with utility functions
const newFunded = addDecimals(tranche.funded, payment.amount);
const isFullyFunded = compareDecimals(newFunded, tranche.capital) >= 0;
```

---

### 3. Address Validation

**File:** `packages/backend/src/dto/subscription.dto.ts`

**Current Code:**
```typescript
address: z.string().min(1),
```

**Fixed Code:**
```typescript
address: z.string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address format')
  .or(z.string().email().describe('Email address for off-chain subscriptions')),
```

Or create separate validation:
```typescript
const ethereumAddressSchema = z.string().regex(
  /^0x[a-fA-F0-9]{40}$/,
  'Invalid Ethereum address format'
);

const addressSchema = z.union([
  ethereumAddressSchema,
  z.string().email('Invalid email address'),
]);

export const createSubscriptionDto = z.object({
  // ...
  address: addressSchema,
  // ...
});
```

---

### 4. Transaction Retry Logic

**File:** `packages/backend/src/utils/transaction.ts`

**Current Code (Line 30-32):**
```typescript
if (!isRetryable || attempt === maxRetries) {
  throw error;
}
```

**Fixed Code:**
```typescript
if (!isRetryable) {
  throw error;
}

if (attempt === maxRetries) {
  throw error;
}
```

---

### 5. Whitelist Authorization

**File:** `packages/backend/src/services/whitelist.service.ts`

**Add ownership check to all methods:**

```typescript
async addToWhitelist(poolId: string, address: string, userId: string) {
  // Verify user owns the pool
  const pool = await this.poolRepository.findById(poolId);
  if (!pool) {
    throw new NotFoundError('Pool');
  }
  
  if (pool.originatorId !== userId) {
    throw new AuthorizationError('You can only modify whitelists for your own pools');
  }
  
  // ... rest of implementation
}
```

---

## Priority 2: Fix Soon

### 6. Type Safety: Remove `as any`

**File:** `packages/backend/src/repositories/subscription.repository.ts:68`

**Current:**
```typescript
where.status = params.status as any;
```

**Fixed:**
```typescript
import { SubscriptionStatus } from '@prisma/client';

if (params.status) {
  // Validate status is valid enum value
  if (Object.values(SubscriptionStatus).includes(params.status as SubscriptionStatus)) {
    where.status = params.status as SubscriptionStatus;
  } else {
    throw new ValidationError(`Invalid status: ${params.status}`);
  }
}
```

---

### 7. Date Range Validation

**File:** `packages/backend/src/dto/securitization.dto.ts`

**Add refinement:**
```typescript
export const createSecuritizationDto = z.object({
  // ... existing fields
  openDate: z.string().datetime().optional(),
  closeDate: z.string().datetime().optional(),
  maturityDate: z.string().datetime().optional(),
}).refine(
  (data) => {
    if (!data.openDate || !data.closeDate) return true;
    return new Date(data.openDate) < new Date(data.closeDate);
  },
  { message: 'closeDate must be after openDate', path: ['closeDate'] }
).refine(
  (data) => {
    if (!data.closeDate || !data.maturityDate) return true;
    return new Date(data.closeDate) < new Date(data.maturityDate);
  },
  { message: 'maturityDate must be after closeDate', path: ['maturityDate'] }
);
```

---

## Implementation Checklist

- [ ] Fix race condition in subscription funding
- [ ] Implement Decimal utility functions
- [ ] Replace all Number() conversions with Decimal utilities
- [ ] Add address format validation
- [ ] Fix transaction retry logic
- [ ] Add authorization checks to whitelist service
- [ ] Remove `as any` type assertions
- [ ] Add date range validation
- [ ] Add comprehensive error logging
- [ ] Add input sanitization

---

## Testing After Fixes

After implementing fixes, run:

```bash
# Run all tests
pnpm test

# Run specific test suites
pnpm test subscription.service.test.ts
pnpm test securitization.service.test.ts

# Check coverage
pnpm test:coverage
```
