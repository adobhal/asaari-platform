import { PoolRepository } from '../repositories/pool.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { prisma } from '../config/database.js';

// Deterministic RNG using mulberry32
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface LoanGenerationParams {
  numLoans?: number;
  totalPrincipal?: number;
  seed?: number;
  btcPriceUsd?: number;
}

interface GeneratedLoan {
  principal: number;
  rateBps: number;
  ltvBps: number;
  collateralSats?: bigint;
}

export class LoanGenerationService {
  private poolRepository: PoolRepository;

  constructor() {
    this.poolRepository = new PoolRepository();
  }

  async generateLoans(
    poolId: string,
    params: LoanGenerationParams = {}
  ): Promise<{ loans: GeneratedLoan[]; totalPrincipal: number; seed: number }> {
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    if (pool.status !== 'DRAFT') {
      throw new ValidationError('Loans can only be generated for DRAFT pools');
    }

    const numLoans = params.numLoans || 267;
    const targetTotalPrincipal = params.totalPrincipal || 40_000_000;
    const seed = params.seed || Math.floor(Math.random() * 1000000);
    const btcPriceUsd = params.btcPriceUsd || 45000;

    const rng = mulberry32(seed);
    const loans: GeneratedLoan[] = [];
    let totalPrincipal = 0;

    // Generate loans
    for (let i = 0; i < numLoans; i++) {
      // Principal: Normal distribution (μ=$150k, σ=$50k, min=$50k, max=$400k)
      const principal = this.normalRandom(rng, 150000, 50000, 50000, 400000);

      // Interest Rate: Normal distribution (μ=1000 bps, σ=200 bps, min=700, max=1500)
      const rateBps = Math.round(this.normalRandom(rng, 1000, 200, 700, 1500));

      // LTV: 92% safe (4500 bps), 8% risky (5500 bps)
      const ltvBps = rng() < 0.92 ? 4500 : 5500;

      // Collateral: Calculated from principal, LTV, and BTC price
      const collateralValue = principal / (ltvBps / 10000);
      const collateralSats = BigInt(Math.floor((collateralValue / btcPriceUsd) * 100_000_000));

      loans.push({
        principal,
        rateBps,
        ltvBps,
        collateralSats,
      });

      totalPrincipal += principal;
    }

    // Scale to match target total principal
    const scaleFactor = targetTotalPrincipal / totalPrincipal;
    const scaledLoans = loans.map((loan) => ({
      ...loan,
      principal: Math.round(loan.principal * scaleFactor),
    }));

    const finalTotalPrincipal = scaledLoans.reduce((sum, loan) => sum + loan.principal, 0);

    return {
      loans: scaledLoans,
      totalPrincipal: finalTotalPrincipal,
      seed,
    };
  }

  async linkLoansToPool(poolId: string, loans: GeneratedLoan[]): Promise<number> {
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Create loans in database
    const createdLoans = await Promise.all(
      loans.map((loan) =>
        prisma.loan.create({
          data: {
            poolId,
            principal: loan.principal,
            rateBps: loan.rateBps,
            ltvBps: loan.ltvBps,
            collateralSats: loan.collateralSats,
            status: 'current',
          },
        })
      )
    );

    // Update pool metrics
    const totalPrincipal = loans.reduce((sum, loan) => sum + loan.principal, 0);
    const avgLoanSize = totalPrincipal / loans.length;
    const weightedAvgRate =
      loans.reduce((sum, loan) => sum + loan.principal * loan.rateBps, 0) / totalPrincipal;
    const avgLtv = loans.reduce((sum, loan) => sum + loan.principal * loan.ltvBps, 0) / totalPrincipal / 10000;

    await prisma.pool.update({
      where: { id: poolId },
      data: {
        totalPrincipal,
        numLoans: loans.length,
        avgLoanSize,
        weightedAvgRate: Math.round(weightedAvgRate),
        avgLtv,
      },
    });

    return createdLoans.length;
  }

  private normalRandom(rng: () => number, mean: number, stdDev: number, min: number, max: number): number {
    // Box-Muller transform for normal distribution
    const u1 = rng();
    const u2 = rng();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const value = mean + z0 * stdDev;
    return Math.max(min, Math.min(max, value));
  }
}
