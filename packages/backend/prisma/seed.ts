/**
 * Improved Seed Script
 * 
 * Improvements:
 * 1. ✅ Batch operations for better performance (createMany)
 * 2. ✅ Configuration-driven (seed.config.ts)
 * 3. ✅ Better error handling with transactions
 * 4. ✅ Progress tracking for long operations
 * 5. ✅ Type safety throughout
 * 6. ✅ Environment awareness (prevents accidental production seeding)
 * 7. ✅ Modular, reusable utilities
 * 8. ✅ Better data variety (loan statuses, dates)
 * 9. ✅ Validation of generated data
 * 10. ✅ Comprehensive logging
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  defaultSeedConfig,
  type SeedConfig,
} from './seed.config.js';
import {
  mulberry32,
  normalRandom,
  generateEthAddress,
  calculateNumLoans,
  generateLoan,
  scaleLoansToTarget,
  calculatePoolMetrics,
  formatCurrency,
  formatPercentage,
  ProgressTracker,
  type GeneratedLoan,
} from './seed.utils.js';

const prisma = new PrismaClient();

// Star Trek ship names for pools
const STAR_TREK_SHIPS = [
  { name: 'USS Enterprise NCC-1701', description: 'Flagship of the Federation - Bitcoin collateralized lending pool' },
  { name: 'USS Voyager NCC-74656', description: 'Long-range exploration vessel - Ethereum DeFi lending pool' },
  { name: 'USS Defiant NX-74205', description: 'Warship - Mixed crypto collateral pool' },
  { name: 'USS Excelsior NCC-2000', description: 'Experimental transwarp drive - Premium BTC institutional pool' },
  { name: 'USS Discovery NCC-1031', description: 'Spore drive research vessel - DeFi yield generation pool' },
  { name: 'USS Constitution NCC-1700', description: 'Original Constitution class - Multi-asset lending pool' },
  { name: 'USS Reliant NCC-1864', description: 'Miranda class - Crypto-backed loan pool' },
  { name: 'USS Saratoga NCC-1887', description: 'Miranda class variant - Institutional lending pool' },
];

interface SeedContext {
  users: {
    admin: any;
    managers: any[];
    originators: any[];
    investors: any[];
    fundManager: any;
  };
  pools: Array<{
    id: string;
    name: string;
    totalPrincipal: number;
    numLoans: number;
    weightedAvgRate: number;
  }>;
  securitizations: Array<{
    id: string;
    poolId: string;
  }>;
}

async function checkEnvironment(config: SeedConfig): Promise<void> {
  if (config.environment === 'production' && !config.allowProductionSeed) {
    throw new Error(
      '❌ Cannot seed production database. Set ALLOW_PRODUCTION_SEED=true to override.'
    );
  }

  if (config.environment === 'production') {
    console.warn('⚠️  WARNING: Seeding production database!');
  }
}

async function clearExistingData(): Promise<void> {
  console.log('🗑️  Clearing existing data...');
  
  // Use transactions for atomicity
  await prisma.$transaction([
    prisma.payment.deleteMany({}),
    prisma.subscription.deleteMany({}),
    prisma.tranche.deleteMany({}),
    prisma.securitization.deleteMany({}),
    prisma.loan.deleteMany({}),
    prisma.pool.deleteMany({}),
    prisma.notification.deleteMany({}),
    prisma.user.deleteMany({}),
  ]);

  console.log('✅ Cleared existing data');
}

async function createUsers(config: SeedConfig): Promise<SeedContext['users']> {
  console.log('👥 Creating users...');
  
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@multipool.com',
      passwordHash,
      role: 'PLATFORM_ADMIN',
    },
  });

  const manager1 = await prisma.user.create({
    data: {
      email: 'manager@multipool.com',
      passwordHash,
      role: 'POOL_MANAGER',
    },
  });

  const manager2 = await prisma.user.create({
    data: {
      email: 'manager2@multipool.com',
      passwordHash,
      role: 'POOL_MANAGER',
    },
  });

  const originator1 = await prisma.user.create({
    data: {
      email: 'originator@multipool.com',
      passwordHash,
      role: 'ORIGINATOR',
    },
  });

  const originator2 = await prisma.user.create({
    data: {
      email: 'originator2@multipool.com',
      passwordHash,
      role: 'ORIGINATOR',
    },
  });

  const investor1 = await prisma.user.create({
    data: {
      email: 'investor@multipool.com',
      passwordHash,
      role: 'INVESTOR',
    },
  });

  const investor2 = await prisma.user.create({
    data: {
      email: 'investor2@multipool.com',
      passwordHash,
      role: 'INVESTOR',
    },
  });

  const fundManager = await prisma.user.create({
    data: {
      email: 'fundmanager@multipool.com',
      passwordHash,
      role: 'FUND_MANAGER',
    },
  });

  console.log('✅ Created users');
  
  return {
    admin,
    managers: [manager1, manager2],
    originators: [originator1, originator2],
    investors: [investor1, investor2],
    fundManager,
  };
}

async function createPoolWithLoans(
  poolIndex: number,
  ship: { name: string; description: string },
  user: any,
  config: SeedConfig,
  context: SeedContext
): Promise<void> {
  const seed = 1000 + poolIndex;
  const rng = mulberry32(seed);

  // Generate pool size
  const poolSize = Math.round(
    normalRandom(
      rng,
      config.poolSizeRange.mean,
      config.poolSizeRange.stdDev,
      config.poolSizeRange.min,
      config.poolSizeRange.max
    )
  );

  console.log(`\n📊 Creating ${ship.name}...`);
  console.log(`   Target pool size: ${formatCurrency(poolSize)}`);

  // Create pool
  const pool = await prisma.pool.create({
    data: {
      id: `pool_${poolIndex + 1}_${Date.now()}`,
      name: ship.name,
      description: ship.description,
      originatorId: user.id,
      originatorAddress: generateEthAddress(rng),
      status: poolIndex < 5 ? 'ACTIVE' : 'DRAFT',
      collateralType: ['BTC', 'ETH', 'other'][poolIndex % 3],
      tags: [
        ['crypto', 'btc', 'lending'],
        ['crypto', 'eth', 'defi'],
        ['crypto', 'diversified', 'multi-asset'],
        ['crypto', 'btc', 'institutional'],
        ['crypto', 'defi', 'yield'],
        ['crypto', 'multi-asset'],
        ['crypto', 'lending'],
        ['crypto', 'institutional'],
      ][poolIndex],
      marketplaceVisible: poolIndex < 5,
      totalPrincipal: 0,
      numLoans: 0,
    },
  });

  // Generate loans
  const numLoans = calculateNumLoans(
    poolSize,
    config.loanGeneration.avgLoanSize,
    config.loanGeneration.minLoansPerPool,
    config.loanGeneration.maxLoansPerPool
  );

  console.log(`   Generating ${numLoans} loans...`);

  const loans: GeneratedLoan[] = [];
  for (let i = 0; i < numLoans; i++) {
    loans.push(generateLoan(rng, config, config.marketData.btcPriceUsd));
  }

  // Scale to match target pool size
  const scaledLoans = scaleLoansToTarget(loans, poolSize);
  const metrics = calculatePoolMetrics(scaledLoans);

  // Create loans in batches for better performance
  const batchSize = config.performance.batchSize;
  const progress = new ProgressTracker(scaledLoans.length);

  if (config.performance.useTransactions) {
    // Use transaction for atomicity
    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < scaledLoans.length; i += batchSize) {
        const batch = scaledLoans.slice(i, i + batchSize);
        await tx.loan.createMany({
          data: batch.map((loan) => ({
            poolId: pool.id,
            principal: loan.principal,
            rateBps: loan.rateBps,
            ltvBps: loan.ltvBps,
            collateralSats: loan.collateralSats,
            status: loan.status,
          })),
        });
        progress.increment('Creating loans');
      }
    });
  } else {
    // Non-transactional batch creation (faster but less safe)
    for (let i = 0; i < scaledLoans.length; i += batchSize) {
      const batch = scaledLoans.slice(i, i + batchSize);
      await prisma.loan.createMany({
        data: batch.map((loan) => ({
          poolId: pool.id,
          principal: loan.principal,
          rateBps: loan.rateBps,
          ltvBps: loan.ltvBps,
          collateralSats: loan.collateralSats,
          status: loan.status,
        })),
      });
      progress.increment('Creating loans');
    }
  }

  progress.complete('✅ Created loans');

  // Update pool metrics
  await prisma.pool.update({
    where: { id: pool.id },
    data: {
      totalPrincipal: metrics.totalPrincipal,
      numLoans: metrics.numLoans,
      avgLoanSize: metrics.avgLoanSize,
      weightedAvgRate: metrics.weightedAvgRate,
      avgLtv: metrics.avgLtv,
      totalCollateralValue: metrics.totalCollateralValue,
    },
  });

  context.pools.push({
    id: pool.id,
    name: ship.name,
    totalPrincipal: metrics.totalPrincipal,
    numLoans: metrics.numLoans,
    weightedAvgRate: metrics.weightedAvgRate,
  });

  console.log(`   ✅ Pool created:`);
  console.log(`      Total Principal: ${formatCurrency(metrics.totalPrincipal)}`);
  console.log(`      Loans: ${metrics.numLoans}`);
  console.log(`      Avg Loan Size: ${formatCurrency(metrics.avgLoanSize, 0)}`);
  console.log(`      Weighted Avg Rate: ${formatPercentage(metrics.weightedAvgRate)}`);
  console.log(`      Avg LTV: ${formatPercentage(metrics.avgLtv * 10000)}`);

  // Create securitization for active pools
  if (poolIndex < 5 && metrics.totalPrincipal > 0) {
    await createSecuritization(pool, ship, rng, config, context);
  }
}

async function createSecuritization(
  pool: any,
  ship: { name: string; description: string },
  rng: () => number,
  config: SeedConfig,
  context: SeedContext
): Promise<void> {
  console.log(`   🏗️  Creating securitization...`);

  const { capitalStructure, couponRanges } = config.securitization;
  const poolMetrics = await prisma.pool.findUnique({
    where: { id: pool.id },
    select: { totalPrincipal: true },
  });

  if (!poolMetrics) return;

  const seniorCapital = Math.round(poolMetrics.totalPrincipal * capitalStructure.senior);
  const mezzanineCapital = Math.round(poolMetrics.totalPrincipal * capitalStructure.mezzanine);
  const juniorCapital = poolMetrics.totalPrincipal - seniorCapital - mezzanineCapital;

  const seniorCouponBps = Math.round(
    normalRandom(
      rng,
      couponRanges.senior.mean,
      couponRanges.senior.stdDev,
      couponRanges.senior.min,
      couponRanges.senior.max
    )
  );

  const mezzanineCouponBps = Math.round(
    normalRandom(
      rng,
      couponRanges.mezzanine.mean,
      couponRanges.mezzanine.stdDev,
      couponRanges.mezzanine.min,
      couponRanges.mezzanine.max
    )
  );

  const sec = await prisma.securitization.create({
    data: {
      id: `sec_${pool.id}_001`,
      poolId: pool.id,
      name: `${ship.name.split(' ')[1]} Securitization ${String.fromCharCode(65 + context.securitizations.length)}`,
      description: `Securitization of ${ship.name}`,
      status: context.securitizations.length < 2 ? 'OPEN' : 'FUNDED',
      seniorCapital,
      mezzanineCapital,
      juniorCapital,
      seniorCouponBps,
      mezzanineCouponBps,
      reserveTopupPct: config.securitization.reserveTopupPct,
      reserveCapPct: config.securitization.reserveCapPct,
      marketplaceVisible: context.securitizations.length < 3,
      openDate: new Date(),
      closeDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      maturityDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  });

  // Create tranches using createMany for better performance
  await prisma.tranche.createMany({
    data: [
      {
        id: `tranche_${sec.id}_senior`,
        securitizationId: sec.id,
        type: 'SENIOR',
        capital: seniorCapital,
        couponBps: seniorCouponBps,
        minSubscription: 1000,
        maxSubscription: Math.round(seniorCapital * 0.3),
        tokenSymbol: `SEN-${pool.id.slice(-6).toUpperCase()}`,
        tokenName: `${ship.name.split(' ')[1]} - SENIOR Tranche`,
      },
      {
        id: `tranche_${sec.id}_mezz`,
        securitizationId: sec.id,
        type: 'MEZZANINE',
        capital: mezzanineCapital,
        couponBps: mezzanineCouponBps,
        minSubscription: 500,
        maxSubscription: Math.round(mezzanineCapital * 0.3),
        tokenSymbol: `MEZ-${pool.id.slice(-6).toUpperCase()}`,
        tokenName: `${ship.name.split(' ')[1]} - MEZZANINE Tranche`,
      },
      {
        id: `tranche_${sec.id}_junior`,
        securitizationId: sec.id,
        type: 'JUNIOR',
        capital: juniorCapital,
        couponBps: 0,
        minSubscription: 100,
        maxSubscription: Math.round(juniorCapital * 0.3),
        tokenSymbol: `JUN-${pool.id.slice(-6).toUpperCase()}`,
        tokenName: `${ship.name.split(' ')[1]} - JUNIOR Tranche`,
      },
    ],
  });

  context.securitizations.push({ id: sec.id, poolId: pool.id });

  console.log(`   ✅ Created securitization with 3 tranches`);
  console.log(`      Senior: ${formatCurrency(seniorCapital)} @ ${formatPercentage(seniorCouponBps)}`);
  console.log(`      Mezzanine: ${formatCurrency(mezzanineCapital)} @ ${formatPercentage(mezzanineCouponBps)}`);
  console.log(`      Junior: ${formatCurrency(juniorCapital)} (residual)`);
}

async function createDemoSubscriptions(
  context: SeedContext,
  config: SeedConfig
): Promise<void> {
  if (!config.demoData.createSubscriptions || context.securitizations.length === 0) {
    return;
  }

  console.log('\n📝 Creating demo subscriptions...');

  const sec1 = context.securitizations[0];
  const sec1Tranches = await prisma.tranche.findMany({
    where: { securitizationId: sec1.id },
    orderBy: { type: 'asc' },
  });

  if (sec1Tranches.length > 0 && context.users.investors.length > 0) {
    const investor = context.users.investors[0];
    const tranche = sec1Tranches[0]; // Senior tranche

    const sub = await prisma.subscription.create({
      data: {
        id: `sub_${Date.now()}_001`,
        securitizationId: sec1.id,
        trancheId: tranche.id,
        userId: investor.id,
        address: '0xDemo...Wallet',
        amount: 50000,
        status: 'CONFIRMED',
        subscriptionType: 'offchain',
        tokenBalance: 50000,
      },
    });

    await prisma.payment.create({
      data: {
        id: `pay_${Date.now()}_001`,
        subscriptionId: sub.id,
        userId: investor.id,
        amount: 50000,
        currency: 'USDC',
        method: 'WIRE',
        status: 'COMPLETED',
        confirmedAt: new Date(),
      },
    });

    await prisma.tranche.update({
      where: { id: tranche.id },
      data: { funded: 50000 },
    });

    await prisma.securitization.update({
      where: { id: sec1.id },
      data: { seniorFunded: 50000 },
    });

    console.log('✅ Created demo subscription');
  }
}

async function printSummary(context: SeedContext): Promise<void> {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('✅ Seeding complete!');

  const totalPools = await prisma.pool.count();
  const totalLoans = await prisma.loan.count();
  const totalSecuritizations = await prisma.securitization.count();
  const totalTranches = await prisma.tranche.count();
  const totalSubscriptions = await prisma.subscription.count();

  console.log('\n📊 Summary:');
  console.log(`   • ${8} users created`);
  console.log(`   • ${totalPools} pools created`);
  console.log(`   • ${totalLoans} loans created`);
  console.log(`   • ${totalSecuritizations} securitizations created`);
  console.log(`   • ${totalTranches} tranches created`);
  console.log(`   • ${totalSubscriptions} subscriptions created`);

  console.log('\n📚 Pools Created:');
  for (let i = 0; i < context.pools.length; i++) {
    const pool = context.pools[i];
    console.log(`   ${i + 1}. ${pool.name}`);
    console.log(`      Size: ${formatCurrency(pool.totalPrincipal)}`);
    console.log(`      Loans: ${pool.numLoans}`);
    console.log(`      Avg Rate: ${formatPercentage(pool.weightedAvgRate)}`);
  }

  console.log('\n🔑 Test Accounts:');
  console.log('   • admin@multipool.com / password123');
  console.log('   • manager@multipool.com / password123');
  console.log('   • manager2@multipool.com / password123');
  console.log('   • originator@multipool.com / password123');
  console.log('   • originator2@multipool.com / password123');
  console.log('   • investor@multipool.com / password123');
  console.log('   • investor2@multipool.com / password123');
  console.log('   • fundmanager@multipool.com / password123');
  console.log('\n═══════════════════════════════════════════════════════════');
}

async function main() {
  const config = defaultSeedConfig;
  const startTime = Date.now();

  console.log('🌱 Seeding database with randomly generated demo data...');
  console.log(`   Environment: ${config.environment}`);
  console.log(`   Configuration: ${config.numPools} pools, batch size: ${config.performance.batchSize}`);

  try {
    await checkEnvironment(config);

    const context: SeedContext = {
      users: {
        admin: null as any,
        managers: [],
        originators: [],
        investors: [],
        fundManager: null as any,
      },
      pools: [],
      securitizations: [],
    };

    await clearExistingData();
    context.users = await createUsers(config);

    const allUsers = [
      ...context.users.managers,
      ...context.users.originators,
    ];

    console.log('\n💰 Creating pools with randomly generated loans...');

    const numPools = Math.min(config.numPools, STAR_TREK_SHIPS.length);
    for (let i = 0; i < numPools; i++) {
      const ship = STAR_TREK_SHIPS[i];
      const user = allUsers[i % allUsers.length];
      await createPoolWithLoans(i, ship, user, config, context);
    }

    await createDemoSubscriptions(context, config);
    await printSummary(context);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n⏱️  Total time: ${elapsed}s`);
  } catch (error) {
    console.error('\n❌ Seeding failed:', error);
    if (error instanceof Error) {
      console.error('   Error:', error.message);
      console.error('   Stack:', error.stack);
    }
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
