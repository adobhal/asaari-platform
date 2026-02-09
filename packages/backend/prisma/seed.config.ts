/**
 * Seed Configuration
 * Centralized configuration for database seeding
 */

export interface SeedConfig {
  // Environment
  environment: 'development' | 'production' | 'test';
  allowProductionSeed: boolean;

  // Pool generation
  numPools: number;
  poolSizeRange: {
    min: number;
    max: number;
    mean: number;
    stdDev: number;
  };

  // Loan generation
  loanGeneration: {
    avgLoanSize: number;
    loanSizeRange: {
      min: number;
      max: number;
      mean: number;
      stdDev: number;
    };
    interestRateRange: {
      min: number; // in bps
      max: number; // in bps
      mean: number; // in bps
      stdDev: number; // in bps
    };
    ltvRange: {
      min: number; // in bps
      max: number; // in bps
      mean: number; // in bps
      stdDev: number; // in bps
    };
    minLoansPerPool: number;
    maxLoansPerPool: number;
  };

  // Securitization
  securitization: {
    capitalStructure: {
      senior: number; // percentage (0-1)
      mezzanine: number; // percentage (0-1)
      junior: number; // percentage (0-1) - calculated as remainder
    };
    couponRanges: {
      senior: {
        min: number; // in bps
        max: number; // in bps
        mean: number; // in bps
        stdDev: number; // in bps
      };
      mezzanine: {
        min: number; // in bps
        max: number; // in bps
        mean: number; // in bps
        stdDev: number; // in bps
      };
    };
    reserveTopupPct: number;
    reserveCapPct: number;
  };

  // Market data
  marketData: {
    btcPriceUsd: number;
  };

  // Performance
  performance: {
    batchSize: number; // Number of loans to create per batch
    useTransactions: boolean;
  };

  // Demo data
  demoData: {
    createSubscriptions: boolean;
    numSubscriptions: number;
    createNotifications: boolean;
  };
}

export const defaultSeedConfig: SeedConfig = {
  environment: (process.env.NODE_ENV as any) || 'development',
  allowProductionSeed: process.env.ALLOW_PRODUCTION_SEED === 'true',

  numPools: parseInt(process.env.SEED_NUM_POOLS || '8', 10),
  
  poolSizeRange: {
    min: 10_000_000, // $10M
    max: 50_000_000, // $50M
    mean: 30_000_000, // $30M
    stdDev: 10_000_000, // $10M
  },

  loanGeneration: {
    avgLoanSize: 150_000,
    loanSizeRange: {
      min: 50_000,
      max: 1_000_000,
      mean: 150_000,
      stdDev: 50_000,
    },
    interestRateRange: {
      min: 800, // 8%
      max: 1300, // 13%
      mean: 1050, // 10.5%
      stdDev: 125, // 1.25%
    },
    ltvRange: {
      min: 6000, // 60%
      max: 8000, // 80%
      mean: 7000, // 70%
      stdDev: 500, // 5%
    },
    minLoansPerPool: 50,
    maxLoansPerPool: 500,
  },

  securitization: {
    capitalStructure: {
      senior: 0.55, // 55%
      mezzanine: 0.30, // 30%
      junior: 0.15, // 15% (calculated)
    },
    couponRanges: {
      senior: {
        min: 350, // 3.5%
        max: 550, // 5.5%
        mean: 450, // 4.5%
        stdDev: 50, // 0.5%
      },
      mezzanine: {
        min: 750, // 7.5%
        max: 1100, // 11%
        mean: 900, // 9%
        stdDev: 100, // 1%
      },
    },
    reserveTopupPct: 0.05, // 5%
    reserveCapPct: 0.10, // 10%
  },

  marketData: {
    btcPriceUsd: parseFloat(process.env.BTC_PRICE_USD || '45000'),
  },

  performance: {
    batchSize: parseInt(process.env.SEED_BATCH_SIZE || '100', 10),
    useTransactions: process.env.SEED_USE_TRANSACTIONS !== 'false',
  },

  demoData: {
    createSubscriptions: true,
    numSubscriptions: parseInt(process.env.SEED_NUM_SUBSCRIPTIONS || '1', 10),
    createNotifications: false,
  },
};
