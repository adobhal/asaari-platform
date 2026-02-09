/**
 * Seed Utility Functions
 * Reusable functions for data generation
 */

import type { SeedConfig } from './seed.config.js';

// Deterministic RNG using mulberry32
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box-Muller transform for normal distribution
export function normalRandom(
  rng: () => number,
  mean: number,
  stdDev: number,
  min: number,
  max: number
): number {
  const u1 = rng();
  const u2 = rng();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const value = mean + z0 * stdDev;
  return Math.max(min, Math.min(max, value));
}

// Generate a random Ethereum address
export function generateEthAddress(rng: () => number): string {
  const hex = Array.from({ length: 40 }, () => {
    const val = Math.floor(rng() * 16);
    return val.toString(16);
  }).join('');
  return `0x${hex}`;
}

// Calculate number of loans based on pool size and average loan size
export function calculateNumLoans(
  poolSize: number,
  avgLoanSize: number,
  minLoans: number,
  maxLoans: number
): number {
  const estimated = Math.round(poolSize / avgLoanSize);
  return Math.max(minLoans, Math.min(maxLoans, estimated));
}

// Generate loan data
export interface GeneratedLoan {
  principal: number;
  rateBps: number;
  ltvBps: number;
  collateralSats: bigint;
  status: string;
}

export function generateLoan(
  rng: () => number,
  config: SeedConfig,
  btcPriceUsd: number
): GeneratedLoan {
  const { loanGeneration, marketData } = config;

  // Loan size: Normal distribution
  const principal = Math.round(
    normalRandom(
      rng,
      loanGeneration.loanSizeRange.mean,
      loanGeneration.loanSizeRange.stdDev,
      loanGeneration.loanSizeRange.min,
      loanGeneration.loanSizeRange.max
    )
  );

  // Interest rate: Normal distribution
  const rateBps = Math.round(
    normalRandom(
      rng,
      loanGeneration.interestRateRange.mean,
      loanGeneration.interestRateRange.stdDev,
      loanGeneration.interestRateRange.min,
      loanGeneration.interestRateRange.max
    )
  );

  // LTV: Normal distribution
  const ltvBps = Math.round(
    normalRandom(
      rng,
      loanGeneration.ltvRange.mean,
      loanGeneration.ltvRange.stdDev,
      loanGeneration.ltvRange.min,
      loanGeneration.ltvRange.max
    )
  );

  // Collateral calculation
  const collateralValue = principal / (ltvBps / 10000);
  const collateralSats = BigInt(
    Math.floor((collateralValue / btcPriceUsd) * 100_000_000)
  );

  return {
    principal,
    rateBps,
    ltvBps,
    collateralSats,
    status: 'current',
  };
}

// Scale loans to match target pool size
export function scaleLoansToTarget(
  loans: GeneratedLoan[],
  targetTotal: number
): GeneratedLoan[] {
  const currentTotal = loans.reduce((sum, loan) => sum + loan.principal, 0);
  if (currentTotal === 0) return loans;

  const scaleFactor = targetTotal / currentTotal;
  return loans.map((loan) => ({
    ...loan,
    principal: Math.round(loan.principal * scaleFactor),
  }));
}

// Calculate pool metrics from loans
export interface PoolMetrics {
  totalPrincipal: number;
  numLoans: number;
  avgLoanSize: number;
  weightedAvgRate: number;
  avgLtv: number;
  totalCollateralValue: number;
}

export function calculatePoolMetrics(loans: GeneratedLoan[]): PoolMetrics {
  if (loans.length === 0) {
    return {
      totalPrincipal: 0,
      numLoans: 0,
      avgLoanSize: 0,
      weightedAvgRate: 0,
      avgLtv: 0,
      totalCollateralValue: 0,
    };
  }

  const totalPrincipal = loans.reduce((sum, loan) => sum + loan.principal, 0);
  const numLoans = loans.length;
  const avgLoanSize = totalPrincipal / numLoans;

  const weightedAvgRate = Math.round(
    loans.reduce((sum, loan) => sum + loan.principal * loan.rateBps, 0) /
      totalPrincipal
  );

  const avgLtv =
    loans.reduce((sum, loan) => sum + loan.principal * loan.ltvBps, 0) /
    totalPrincipal /
    10000;

  const totalCollateralValue = loans.reduce(
    (sum, loan) => sum + loan.principal / (loan.ltvBps / 10000),
    0
  );

  return {
    totalPrincipal,
    numLoans,
    avgLoanSize,
    weightedAvgRate,
    avgLtv,
    totalCollateralValue,
  };
}

// Format currency for display
export function formatCurrency(amount: number, decimals = 2): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(decimals)}M`;
  } else if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(decimals)}K`;
  }
  return `$${amount.toFixed(decimals)}`;
}

// Format percentage for display
export function formatPercentage(bps: number, decimals = 2): string {
  return `${(bps / 100).toFixed(decimals)}%`;
}

// Progress tracker
export class ProgressTracker {
  private total: number;
  private current: number;
  private startTime: number;
  private lastUpdate: number;
  private updateInterval: number;

  constructor(total: number, updateIntervalMs: number = 100) {
    this.total = total;
    this.current = 0;
    this.startTime = Date.now();
    this.lastUpdate = Date.now();
    this.updateInterval = updateIntervalMs;
  }

  increment(label?: string): void {
    this.current++;
    const now = Date.now();
    
    // Throttle updates to avoid too much console output
    if (now - this.lastUpdate < this.updateInterval && this.current < this.total) {
      return;
    }
    
    this.lastUpdate = now;
    const percentage = Math.round((this.current / this.total) * 100);
    const elapsed = (now - this.startTime) / 1000;
    const rate = elapsed > 0 ? this.current / elapsed : 0; // items per second
    const remaining = rate > 0 ? Math.round((this.total - this.current) / rate) : 0;

    const message = label 
      ? `${label}: ${this.current}/${this.total} (${percentage}%) | ${rate.toFixed(1)}/s | ~${remaining}s remaining`
      : `Progress: ${this.current}/${this.total} (${percentage}%) | ${rate.toFixed(1)}/s | ~${remaining}s remaining`;
    
    // Clear line and write new message
    process.stdout.write(`\r${message.padEnd(80)}`);
  }

  complete(message?: string): void {
    const elapsed = ((Date.now() - this.startTime) / 1000).toFixed(1);
    // Clear progress line and write completion message
    process.stdout.write(`\r${(message || 'Complete').padEnd(80)}\n`);
    console.log(`   ${message || 'Complete'}: ${this.total} items in ${elapsed}s`);
  }
}
