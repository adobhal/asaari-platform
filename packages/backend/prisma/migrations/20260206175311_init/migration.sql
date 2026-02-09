-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PLATFORM_ADMIN', 'POOL_MANAGER', 'ORIGINATOR', 'FUND_MANAGER', 'INVESTOR');

-- CreateEnum
CREATE TYPE "PoolStatus" AS ENUM ('DRAFT', 'ACTIVE', 'CLOSED', 'LIQUIDATED');

-- CreateEnum
CREATE TYPE "SecuritizationStatus" AS ENUM ('DRAFT', 'OPEN', 'FUNDED', 'ACTIVE', 'MATURED', 'CLOSED');

-- CreateEnum
CREATE TYPE "TrancheType" AS ENUM ('SENIOR', 'MEZZANINE', 'JUNIOR');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('PENDING', 'CONFIRMED', 'ACTIVE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('WIRE', 'ACH', 'CRYPTO', 'CHECK');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'INVESTOR',
    "organizationId" TEXT,
    "kycStatus" TEXT DEFAULT 'pending',
    "kycProvider" TEXT,
    "kycVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "jurisdiction" TEXT,
    "kycStatus" TEXT DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loan_pools" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "originatorId" TEXT NOT NULL,
    "originatorAddress" TEXT,
    "status" "PoolStatus" NOT NULL DEFAULT 'DRAFT',
    "totalPrincipal" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "numLoans" INTEGER NOT NULL DEFAULT 0,
    "avgLoanSize" DECIMAL(20,2),
    "weightedAvgRate" INTEGER,
    "collateralType" TEXT,
    "totalCollateralValue" DECIMAL(20,2),
    "avgLtv" DECIMAL(10,4),
    "tags" TEXT[],
    "metadata" JSONB,
    "marketplaceVisible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "loan_pools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loans" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "principal" DECIMAL(20,2) NOT NULL,
    "rateBps" INTEGER NOT NULL,
    "collateralSats" BIGINT,
    "ltvBps" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'current',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "securitizations" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "SecuritizationStatus" NOT NULL DEFAULT 'DRAFT',
    "seniorCapital" DECIMAL(20,2) NOT NULL,
    "mezzanineCapital" DECIMAL(20,2) NOT NULL,
    "juniorCapital" DECIMAL(20,2) NOT NULL,
    "seniorCouponBps" INTEGER NOT NULL,
    "mezzanineCouponBps" INTEGER NOT NULL,
    "reserveTopupPct" DECIMAL(10,4) NOT NULL,
    "reserveCapPct" DECIMAL(10,4) NOT NULL,
    "seniorFunded" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "mezzanineFunded" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "juniorFunded" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "isFullyFunded" BOOLEAN NOT NULL DEFAULT false,
    "marketplaceVisible" BOOLEAN NOT NULL DEFAULT false,
    "openDate" TIMESTAMP(3),
    "closeDate" TIMESTAMP(3),
    "maturityDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "securitizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tranches" (
    "id" TEXT NOT NULL,
    "securitizationId" TEXT NOT NULL,
    "type" "TrancheType" NOT NULL,
    "capital" DECIMAL(20,2) NOT NULL,
    "couponBps" INTEGER NOT NULL,
    "targetYield" DECIMAL(10,4),
    "funded" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "isFullyFunded" BOOLEAN NOT NULL DEFAULT false,
    "minSubscription" DECIMAL(20,2),
    "maxSubscription" DECIMAL(20,2),
    "tokenSymbol" TEXT,
    "tokenName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tranches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscribers" (
    "id" TEXT NOT NULL,
    "securitizationId" TEXT NOT NULL,
    "trancheId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "subscriptionType" TEXT NOT NULL DEFAULT 'offchain',
    "txHash" TEXT,
    "blockNumber" BIGINT,
    "chainId" INTEGER,
    "tokenBalance" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "claimedAmount" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "subscriptionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USDC',
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentDetails" JSONB,
    "receivedAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "title" TEXT NOT NULL,
    "message" TEXT,
    "actionUrl" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "resourceType" TEXT,
    "resourceId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "securitization_settings" (
    "id" TEXT NOT NULL,
    "securitizationId" TEXT NOT NULL,
    "settings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "securitization_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "loan_pools_originatorId_status_marketplaceVisible_idx" ON "loan_pools"("originatorId", "status", "marketplaceVisible");

-- CreateIndex
CREATE INDEX "loan_pools_status_idx" ON "loan_pools"("status");

-- CreateIndex
CREATE INDEX "loans_poolId_status_idx" ON "loans"("poolId", "status");

-- CreateIndex
CREATE INDEX "securitizations_poolId_status_marketplaceVisible_idx" ON "securitizations"("poolId", "status", "marketplaceVisible");

-- CreateIndex
CREATE INDEX "securitizations_status_idx" ON "securitizations"("status");

-- CreateIndex
CREATE INDEX "tranches_securitizationId_type_idx" ON "tranches"("securitizationId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "tranches_securitizationId_type_key" ON "tranches"("securitizationId", "type");

-- CreateIndex
CREATE INDEX "subscribers_securitizationId_trancheId_address_idx" ON "subscribers"("securitizationId", "trancheId", "address");

-- CreateIndex
CREATE INDEX "subscribers_userId_idx" ON "subscribers"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "subscribers_securitizationId_trancheId_address_key" ON "subscribers"("securitizationId", "trancheId", "address");

-- CreateIndex
CREATE INDEX "payments_subscriptionId_idx" ON "payments"("subscriptionId");

-- CreateIndex
CREATE INDEX "payments_userId_idx" ON "payments"("userId");

-- CreateIndex
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- CreateIndex
CREATE INDEX "notifications_userId_read_createdAt_idx" ON "notifications"("userId", "read", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_userId_createdAt_idx" ON "audit_logs"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_resourceType_resourceId_idx" ON "audit_logs"("resourceType", "resourceId");

-- CreateIndex
CREATE UNIQUE INDEX "securitization_settings_securitizationId_key" ON "securitization_settings"("securitizationId");

-- AddForeignKey
ALTER TABLE "loan_pools" ADD CONSTRAINT "loan_pools_originatorId_fkey" FOREIGN KEY ("originatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "loan_pools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "securitizations" ADD CONSTRAINT "securitizations_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "loan_pools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tranches" ADD CONSTRAINT "tranches_securitizationId_fkey" FOREIGN KEY ("securitizationId") REFERENCES "securitizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscribers" ADD CONSTRAINT "subscribers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscribers" ADD CONSTRAINT "subscribers_securitizationId_fkey" FOREIGN KEY ("securitizationId") REFERENCES "securitizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscribers" ADD CONSTRAINT "subscribers_trancheId_fkey" FOREIGN KEY ("trancheId") REFERENCES "tranches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscribers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "securitization_settings" ADD CONSTRAINT "securitization_settings_securitizationId_fkey" FOREIGN KEY ("securitizationId") REFERENCES "securitizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
