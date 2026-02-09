import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { AuthService } from '../../services/auth.service.js';
import { PoolService } from '../../services/pool.service.js';
import { SecuritizationService } from '../../services/securitization.service.js';
import { SubscriptionService } from '../../services/subscription.service.js';
import { WhitelistService } from '../../services/whitelist.service.js';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * End-to-End Role Interoperability Test
 * 
 * Tests complete workflows across different user roles to ensure
 * business logic and permissions work correctly together.
 */
describe('End-to-End Role Interoperability Tests', () => {
  const users: Record<string, { id: string; tokens: { accessToken: string; refreshToken: string } }> = {};

  beforeAll(async () => {
    // Create and login all role types
    const roles = ['PLATFORM_ADMIN', 'POOL_MANAGER', 'ORIGINATOR', 'FUND_MANAGER', 'INVESTOR'];
    const authService = new AuthService();

    for (const role of roles) {
      const email = `e2e-${role.toLowerCase()}@test.com`;
      const passwordHash = await bcrypt.hash('password123', 12);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: role as any,
        },
      });

      // Login to get tokens
      const loginResult = await authService.login({
        email,
        password: 'password123',
      });

      users[role] = {
        id: user.id,
        tokens: loginResult.tokens,
      };
    }
  });

  afterAll(async () => {
    // Cleanup all test data
    const emails = Object.values(users).map(() => `e2e-${'*'}@test.com`);
    await prisma.subscription.deleteMany({
      where: {
        user: {
          email: { contains: 'e2e-' },
        },
      },
    });
    await prisma.payment.deleteMany({
      where: {
        user: {
          email: { contains: 'e2e-' },
        },
      },
    });
    await prisma.tranche.deleteMany({
      where: {
        securitization: {
          pool: {
            originator: {
              email: { contains: 'e2e-' },
            },
          },
        },
      },
    });
    await prisma.securitization.deleteMany({
      where: {
        pool: {
          originator: {
            email: { contains: 'e2e-' },
          },
        },
      },
    });
    await prisma.loan.deleteMany({
      where: {
        pool: {
          originator: {
            email: { contains: 'e2e-' },
          },
        },
      },
    });
    await prisma.pool.deleteMany({
      where: {
        originator: {
          email: { contains: 'e2e-' },
        },
      },
    });
    await prisma.user.deleteMany({
      where: { email: { contains: 'e2e-' } },
    });
    await prisma.$disconnect();
  });

  describe('Complete Workflow: POOL_MANAGER → INVESTOR', () => {
    it('should complete full workflow: create pool → securitize → subscribe', async () => {
      const poolService = new PoolService();
      const securitizationService = new SecuritizationService();
      const subscriptionService = new SubscriptionService();
      const whitelistService = new WhitelistService();

      // Step 1: POOL_MANAGER creates pool
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'E2E Test Pool',
        description: 'End-to-end test pool',
      });
      expect(pool).toBeDefined();

      // Step 2: POOL_MANAGER adds loans
      const loans = await poolService.uploadLoans(pool.id, users.POOL_MANAGER.id, {
        loans: [
          { principal: 100000, rateBps: 500, ltvBps: 7000 },
        ],
      });
      expect(loans).toHaveLength(1);

      // Step 3: POOL_MANAGER creates securitization
      const sec = await securitizationService.createSecuritization(users.POOL_MANAGER.id, {
        poolId: pool.id,
        name: 'E2E Test Securitization',
        seniorCapital: 60000,
        mezzanineCapital: 25000,
        juniorCapital: 15000,
        seniorCouponBps: 400,
        mezzanineCouponBps: 800,
        reserveTopupPct: 0.05,
        reserveCapPct: 0.10,
      });
      expect(sec).toBeDefined();
      expect(sec.tranches).toHaveLength(3);

      // Step 4: POOL_MANAGER connects to marketplace
      const connected = await securitizationService.connectToMarketplace(
        sec.id,
        users.POOL_MANAGER.id
      );
      expect(connected.marketplaceVisible).toBe(true);

      // Step 5: POOL_MANAGER adds INVESTOR to whitelist
      const investorAddress = '0x9999999999999999999999999999999999999999';
      await whitelistService.addToWhitelist(
        pool.id,
        investorAddress,
        users.POOL_MANAGER.id
      );

      // Step 6: INVESTOR views marketplace securitization
      const marketplaceSec = await securitizationService.getSecuritizationById(
        sec.id,
        users.INVESTOR.id
      );
      expect(marketplaceSec).toBeDefined();

      // Step 7: INVESTOR subscribes to tranche
      const seniorTranche = sec.tranches.find((t) => t.type === 'SENIOR');
      const subscription = await subscriptionService.createSubscription(users.INVESTOR.id, {
        securitizationId: sec.id,
        trancheId: seniorTranche!.id,
        address: investorAddress,
        amount: 5000,
        paymentMethod: 'WIRE',
      });
      expect(subscription).toBeDefined();
      expect(subscription.userId).toBe(users.INVESTOR.id);

      // Step 8: INVESTOR confirms payment
      const payment = await prisma.payment.findFirst({
        where: { subscriptionId: subscription.id },
      });
      const confirmed = await subscriptionService.confirmPayment(
        payment!.id,
        users.INVESTOR.id
      );
      expect(confirmed.status).toBe('CONFIRMED');

      // Verify tranche funding updated
      const updatedTranche = await prisma.tranche.findUnique({
        where: { id: seniorTranche!.id },
      });
      expect(Number(updatedTranche!.funded)).toBeGreaterThan(0);
    });
  });

  describe('Authorization: Cross-Role Access Control', () => {
    it('ORIGINATOR cannot modify POOL_MANAGER pool', async () => {
      const poolService = new PoolService();

      // POOL_MANAGER creates pool
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'Manager Pool',
      });

      // ORIGINATOR tries to update - should fail
      await expect(
        poolService.updatePool(pool.id, users.ORIGINATOR.id, {
          name: 'Hacked Pool',
        })
      ).rejects.toThrow();

      // Cleanup
      await prisma.pool.delete({ where: { id: pool.id } });
    });

    it('INVESTOR cannot access non-marketplace pools', async () => {
      const poolService = new PoolService();

      // POOL_MANAGER creates private pool
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'Private Pool',
      });
      // Ensure not marketplace visible
      await prisma.pool.update({
        where: { id: pool.id },
        data: { marketplaceVisible: false },
      });

      // INVESTOR tries to view - should fail
      await expect(
        poolService.getPoolById(pool.id, users.INVESTOR.id)
      ).rejects.toThrow();

      // Cleanup
      await prisma.pool.delete({ where: { id: pool.id } });
    });

    it('INVESTOR can view marketplace pools', async () => {
      const poolService = new PoolService();

      // POOL_MANAGER creates marketplace pool
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'Public Pool',
      });
      await prisma.pool.update({
        where: { id: pool.id },
        data: { marketplaceVisible: true },
      });

      // INVESTOR should be able to view
      const viewedPool = await poolService.getPoolById(pool.id, users.INVESTOR.id);
      expect(viewedPool).toBeDefined();

      // Cleanup
      await prisma.pool.delete({ where: { id: pool.id } });
    });
  });

  describe('Business Logic: Ownership Validation', () => {
    it('users can only manage their own resources', async () => {
      const poolService = new PoolService();
      const securitizationService = new SecuritizationService();

      // POOL_MANAGER creates pool and securitization
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'Ownership Test Pool',
      });

      await poolService.uploadLoans(pool.id, users.POOL_MANAGER.id, {
        loans: [{ principal: 100000, rateBps: 500 }],
      });

      const sec = await securitizationService.createSecuritization(users.POOL_MANAGER.id, {
        poolId: pool.id,
        name: 'Ownership Test Sec',
        seniorCapital: 60000,
        mezzanineCapital: 25000,
        juniorCapital: 15000,
        seniorCouponBps: 400,
        mezzanineCouponBps: 800,
        reserveTopupPct: 0.05,
        reserveCapPct: 0.10,
      });

      // ORIGINATOR cannot connect POOL_MANAGER's securitization to marketplace
      await expect(
        securitizationService.connectToMarketplace(sec.id, users.ORIGINATOR.id)
      ).rejects.toThrow();

      // Cleanup
      await prisma.tranche.deleteMany({ where: { securitizationId: sec.id } });
      await prisma.securitization.delete({ where: { id: sec.id } });
      await prisma.loan.deleteMany({ where: { poolId: pool.id } });
      await prisma.pool.delete({ where: { id: pool.id } });
    });
  });

  describe('Subscription Flow: Multiple Investors', () => {
    it('multiple investors can subscribe to same tranche', async () => {
      const poolService = new PoolService();
      const securitizationService = new SecuritizationService();
      const subscriptionService = new SubscriptionService();
      const whitelistService = new WhitelistService();

      // Setup: Create pool and securitization
      const pool = await poolService.createPool(users.POOL_MANAGER.id, {
        name: 'Multi-Investor Pool',
      });

      await poolService.uploadLoans(pool.id, users.POOL_MANAGER.id, {
        loans: [{ principal: 100000, rateBps: 500 }],
      });

      const sec = await securitizationService.createSecuritization(users.POOL_MANAGER.id, {
        poolId: pool.id,
        name: 'Multi-Investor Sec',
        seniorCapital: 60000,
        mezzanineCapital: 25000,
        juniorCapital: 15000,
        seniorCouponBps: 400,
        mezzanineCouponBps: 800,
        reserveTopupPct: 0.05,
        reserveCapPct: 0.10,
      });

      await securitizationService.connectToMarketplace(sec.id, users.POOL_MANAGER.id);

      const seniorTranche = sec.tranches.find((t) => t.type === 'SENIOR')!;

      // Add multiple investors to whitelist
      const investor1Address = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
      const investor2Address = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
      const investor3Address = '0xcccccccccccccccccccccccccccccccccccccccc';

      await whitelistService.addToWhitelist(pool.id, investor1Address, users.POOL_MANAGER.id);
      await whitelistService.addToWhitelist(pool.id, investor2Address, users.POOL_MANAGER.id);
      await whitelistService.addToWhitelist(pool.id, investor3Address, users.POOL_MANAGER.id);

      // Create additional investor users
      const investor2 = await prisma.user.create({
        data: {
          email: 'e2e-investor2@test.com',
          passwordHash: await bcrypt.hash('password123', 12),
          role: 'INVESTOR',
        },
      });

      const investor3 = await prisma.user.create({
        data: {
          email: 'e2e-investor3@test.com',
          passwordHash: await bcrypt.hash('password123', 12),
          role: 'INVESTOR',
        },
      });

      // Multiple investors subscribe
      const sub1 = await subscriptionService.createSubscription(users.INVESTOR.id, {
        securitizationId: sec.id,
        trancheId: seniorTranche.id,
        address: investor1Address,
        amount: 10000,
        paymentMethod: 'WIRE',
      });

      const sub2 = await subscriptionService.createSubscription(investor2.id, {
        securitizationId: sec.id,
        trancheId: seniorTranche.id,
        address: investor2Address,
        amount: 15000,
        paymentMethod: 'WIRE',
      });

      const sub3 = await subscriptionService.createSubscription(investor3.id, {
        securitizationId: sec.id,
        trancheId: seniorTranche.id,
        address: investor3Address,
        amount: 20000,
        paymentMethod: 'WIRE',
      });

      expect(sub1).toBeDefined();
      expect(sub2).toBeDefined();
      expect(sub3).toBeDefined();

      // Each investor can only see their own subscriptions
      const investor1Subs = await subscriptionService.listSubscriptions({
        userId: users.INVESTOR.id,
      });
      expect(investor1Subs.some((s) => s.id === sub1.id)).toBe(true);
      expect(investor1Subs.some((s) => s.id === sub2.id)).toBe(false);

      // Cleanup
      await prisma.payment.deleteMany({
        where: { subscriptionId: { in: [sub1.id, sub2.id, sub3.id] } },
      });
      await prisma.subscription.deleteMany({
        where: { id: { in: [sub1.id, sub2.id, sub3.id] } },
      });
      await prisma.tranche.deleteMany({ where: { securitizationId: sec.id } });
      await prisma.securitization.delete({ where: { id: sec.id } });
      await prisma.loan.deleteMany({ where: { poolId: pool.id } });
      await prisma.pool.delete({ where: { id: pool.id } });
      await prisma.user.deleteMany({
        where: { id: { in: [investor2.id, investor3.id] } },
      });
    });
  });
});
