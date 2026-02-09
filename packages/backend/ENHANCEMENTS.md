# Pool-Level Functionality Enhancements

This document describes the enhancements made to match the old securitization engine specification.

## New Database Models

### 1. Whitelist
- **Purpose**: Per-pool address whitelisting for subscriptions
- **Fields**: `poolId`, `address`, `addedBy`, `createdAt`
- **Unique Constraint**: `(poolId, address)`

### 2. Remittance
- **Purpose**: Track interest collections per pool/securitization
- **Fields**: `poolId`, `securitizationId`, `amount`, `period` (YYYY-MM), `recordedBy`, `notes`
- **Use Case**: Record monthly interest income from loans

### 3. Reserve
- **Purpose**: Credit enhancement account per securitization
- **Fields**: `securitizationId`, `balance`, `totalTopups`, `totalDrawdowns`, `lastTopupAt`, `lastDrawdownAt`
- **Use Case**: Reserve account that tops up from remittances and draws down to cover coupon shortfalls

### 4. EpochDistribution
- **Purpose**: Monthly distribution periods with claimable amounts per tranche
- **Fields**: `securitizationId`, `epochId` (sequential), `period`, `remittanceAmount`, `platformFees`, `reserveTopup`, `seniorClaimable`, `mezzanineClaimable`, `juniorClaimable`, `*TotalSupply` (for pro-rata)
- **Use Case**: Track each monthly distribution period

### 5. Claim
- **Purpose**: Track pro-rata claims per epoch/address/tranche
- **Fields**: `epochDistributionId`, `trancheId`, `address`, `userId`, `claimableAmount`, `claimedAmount`, `tokenBalance`
- **Use Case**: Calculate and track what each token holder can claim

### 6. PlatformFeeSettings
- **Purpose**: Configurable platform fees (servicing, trustee, admin, tech)
- **Fields**: `securitizationId` (nullable for global), `servicingFeeBps`, `trusteeFeeBps`, `adminFeeBps`, `platformTechFeeBps`, `totalFeeBps`
- **Use Case**: Configure fee structure per securitization or globally

### 7. CapitalReturn & CapitalReturnClaim
- **Purpose**: Track capital return at maturity
- **Fields**: Similar to epoch distributions but for principal return
- **Use Case**: Return principal to investors at securitization maturity

## New Services

### WhitelistService
- `addToWhitelist(poolId, address, userId)` - Add address to pool whitelist
- `removeFromWhitelist(poolId, address)` - Remove address from whitelist
- `getWhitelist(poolId)` - Get all whitelisted addresses for pool
- `isWhitelisted(poolId, address)` - Check if address is whitelisted

### RemittanceService
- `recordRemittance(securitizationId, amount, period, userId, notes)` - Record interest collection
- `getRemittances(securitizationId)` - Get all remittances for securitization
- `getTotalRemittance(securitizationId)` - Get total remittance amount

### EpochDistributionService
- `distributeEpoch(securitizationId, epochId?)` - **Core waterfall logic**
  - Calculates platform fees
  - Tops up reserve (subject to cap)
  - Pays senior coupon (with reserve drawdown if needed)
  - Pays mezzanine coupon (with reserve drawdown if needed)
  - Remaining goes to junior
  - Creates claim records for all token holders (pro-rata)
- `getEpoch(securitizationId, epochId)` - Get specific epoch distribution
- `getEpochs(securitizationId)` - Get all epochs for securitization

### ClaimService
- `claimDistribution(securitizationId, epochId, trancheId, address, userId)` - Claim distribution
- `getClaimableAmount(securitizationId, epochId, trancheId, address)` - Get claimable amount
- `getUserClaims(userId)` - Get all claims for user
- `getAddressClaims(address)` - Get all claims for address

### ReserveRepository
- `getOrCreate(securitizationId)` - Get or create reserve account
- `topUp(securitizationId, amount)` - Top up reserve
- `drawdown(securitizationId, amount)` - Draw down reserve

## Payment Waterfall Logic

The `distributeEpoch` function implements the waterfall:

1. **Platform Fees** (deducted first)
   - Default: 1.1% total (50+25+25+10 bps)
   - Servicing Fee: 0.5%
   - Trustee Fee: 0.25%
   - Admin Fee: 0.25%
   - Platform Tech Fee: 0.1%

2. **Reserve Top-Up** (up to cap)
   - Percentage of net remittance (default: 5%)
   - Cap: 2% of total principal
   - Cannot exceed cap

3. **Senior Coupon Payment**
   - Fixed monthly: `(seniorCapital × seniorCouponBps / 10,000) / 12`
   - Reserve drawdown if insufficient

4. **Mezzanine Coupon Payment**
   - Fixed monthly: `(mezzanineCapital × mezzanineCouponBps / 10,000) / 12`
   - Reserve drawdown if insufficient

5. **Junior Residual**
   - All remaining cashflow after senior obligations

## Pro-Rata Claim System

When an epoch is distributed:
1. Calculate claimable amounts per tranche
2. Get all active subscriptions (CONFIRMED or ACTIVE)
3. Group by tranche and address
4. Calculate pro-rata share: `(tokenBalance / totalSupply) × claimableForTranche`
5. Create claim records for each holder

When claiming:
1. Find claim record for epoch/tranche/address
2. Calculate remaining claimable: `claimableAmount - claimedAmount`
3. Record claim and update `claimedAmount`

## API Endpoints

### Whitelist
- `POST /api/v1/pools/:poolId/whitelist` - Add address
- `DELETE /api/v1/pools/:poolId/whitelist/:address` - Remove address
- `GET /api/v1/pools/:poolId/whitelist` - Get whitelist

### Remittance
- `POST /api/v1/securitizations/:securitizationId/remittance` - Record remittance
- `GET /api/v1/securitizations/:securitizationId/remittance` - Get remittances

### Epoch Distribution
- `POST /api/v1/securitizations/:securitizationId/distribute` - Distribute epoch
- `GET /api/v1/securitizations/:securitizationId/epoch/:epochId` - Get epoch
- `GET /api/v1/securitizations/:securitizationId/epochs` - Get all epochs

### Claims
- `POST /api/v1/securitizations/:securitizationId/claim` - Claim distribution
- `GET /api/v1/securitizations/:securitizationId/claimable` - Get claimable amount
- `GET /api/v1/claims` - Get user's claims

## Updated Subscription Flow

Subscriptions now:
1. Check whitelist before allowing subscription
2. Update `tokenBalance` when payment is confirmed
3. Update tranche `funded` amounts
4. Update securitization funding status

## Migration Required

Run the following to apply schema changes:

```bash
cd packages/backend
pnpm prisma migrate dev --name add_pool_level_features
```

## Next Steps

1. **Capital Return**: Implement capital return at maturity
2. **Loan Generation**: Add deterministic loan generation endpoint
3. **Frontend**: Update UI to show:
   - Whitelist management
   - Remittance recording
   - Epoch distributions
   - Claim interface
   - Reserve balance display
4. **Platform Fees**: Make fees configurable via PlatformFeeSettings
5. **Testing**: Add comprehensive tests for waterfall logic
