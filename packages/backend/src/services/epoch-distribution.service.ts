import { EpochDistributionRepository } from '../repositories/epoch-distribution.repository.js';
import { RemittanceRepository } from '../repositories/remittance.repository.js';
import { ReserveRepository } from '../repositories/reserve.repository.js';
import { SecuritizationRepository } from '../repositories/securitization.repository.js';
import { SubscriptionRepository } from '../repositories/subscription.repository.js';
import { ClaimRepository } from '../repositories/claim.repository.js';
import { prisma } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export class EpochDistributionService {
  private epochDistributionRepository: EpochDistributionRepository;
  private remittanceRepository: RemittanceRepository;
  private reserveRepository: ReserveRepository;
  private securitizationRepository: SecuritizationRepository;
  private subscriptionRepository: SubscriptionRepository;
  private claimRepository: ClaimRepository;

  constructor() {
    this.epochDistributionRepository = new EpochDistributionRepository();
    this.remittanceRepository = new RemittanceRepository();
    this.reserveRepository = new ReserveRepository();
    this.securitizationRepository = new SecuritizationRepository();
    this.subscriptionRepository = new SubscriptionRepository();
    this.claimRepository = new ClaimRepository();
  }

  async distributeEpoch(securitizationId: string, epochId?: number) {
    const securitization = await this.securitizationRepository.findById(securitizationId);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    if (securitization.status !== 'ACTIVE' && securitization.status !== 'FUNDED') {
      throw new ValidationError('Securitization must be ACTIVE or FUNDED to distribute');
    }

    // Get or determine epoch ID
    if (!epochId) {
      epochId = await this.epochDistributionRepository.getNextEpochId(securitizationId);
    } else {
      // Check if epoch already exists
      const existing = await this.epochDistributionRepository.findByEpoch(
        securitizationId,
        epochId
      );
      if (existing) {
        throw new ValidationError(`Epoch ${epochId} already distributed`);
      }
    }

    // Get total remittance available
    const totalRemittance = await this.remittanceRepository.getTotalRemittance(securitizationId);
    if (totalRemittance <= 0) {
      throw new ValidationError('No remittance available for distribution');
    }

    // Get pool for total principal
    const pool = await prisma.pool.findUnique({
      where: { id: securitization.poolId },
    });
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Get reserve
    const reserve = await this.reserveRepository.getOrCreate(securitizationId);
    const reserveBalance = Number(reserve.balance);
    const reserveCap = Number(securitization.reserveCapPct) * Number(pool.totalPrincipal) / 100;
    const reserveTopupPct = Number(securitization.reserveTopupPct);

    // Calculate platform fees (default: 1.1% total = 50+25+25+10 bps)
    const platformFeeBps = 110; // Total platform fees in bps
    const platformFees = (totalRemittance * platformFeeBps) / 10000;
    const netRemittance = totalRemittance - platformFees;

    // Calculate reserve top-up
    const reserveTopupAmount = (netRemittance * reserveTopupPct);
    const currentReserveBalance = reserveBalance;
    const maxReserveTopup = Math.max(0, reserveCap - currentReserveBalance);
    const actualReserveTopup = Math.min(reserveTopupAmount, maxReserveTopup);

    // Calculate available after reserve top-up
    let availableForDistribution = netRemittance - actualReserveTopup;

    // Calculate tranche coupon payments
    const seniorCapital = Number(securitization.seniorCapital);
    const mezzanineCapital = Number(securitization.mezzanineCapital);
    const juniorCapital = Number(securitization.juniorCapital);
    const seniorCouponBps = securitization.seniorCouponBps;
    const mezzanineCouponBps = securitization.mezzanineCouponBps;

    // Monthly coupon payments
    const seniorMonthlyCoupon = (seniorCapital * seniorCouponBps) / 10000 / 12;
    const mezzanineMonthlyCoupon = (mezzanineCapital * mezzanineCouponBps) / 10000 / 12;

    // Pay senior coupon (with reserve drawdown if needed)
    let seniorClaimable = Math.min(seniorMonthlyCoupon, availableForDistribution);
    if (seniorClaimable < seniorMonthlyCoupon) {
      const shortfall = seniorMonthlyCoupon - seniorClaimable;
      const reserveDrawdown = Math.min(shortfall, currentReserveBalance + actualReserveTopup);
      seniorClaimable += reserveDrawdown;
      if (reserveDrawdown > 0) {
        await this.reserveRepository.drawdown(securitizationId, reserveDrawdown);
      }
    }
    availableForDistribution = Math.max(0, availableForDistribution - seniorMonthlyCoupon);

    // Pay mezzanine coupon (with reserve drawdown if needed)
    let mezzanineClaimable = Math.min(mezzanineMonthlyCoupon, availableForDistribution);
    if (mezzanineClaimable < mezzanineMonthlyCoupon) {
      const shortfall = mezzanineMonthlyCoupon - mezzanineClaimable;
      const currentReserve = await this.reserveRepository.findBySecuritizationId(securitizationId);
      const reserveBalanceAfterSenior = Number(currentReserve?.balance || 0);
      const reserveDrawdown = Math.min(shortfall, reserveBalanceAfterSenior);
      mezzanineClaimable += reserveDrawdown;
      if (reserveDrawdown > 0) {
        await this.reserveRepository.drawdown(securitizationId, reserveDrawdown);
      }
    }
    availableForDistribution = Math.max(0, availableForDistribution - mezzanineMonthlyCoupon);

    // Junior gets remaining
    const juniorClaimable = availableForDistribution;

    // Top up reserve
    if (actualReserveTopup > 0) {
      await this.reserveRepository.topUp(securitizationId, actualReserveTopup);
    }

    // Get tranche total supplies (for pro-rata calculation)
    const tranches = await prisma.tranche.findMany({
      where: { securitizationId },
    });

    const seniorTranche = tranches.find((t) => t.type === 'SENIOR');
    const mezzanineTranche = tranches.find((t) => t.type === 'MEZZANINE');
    const juniorTranche = tranches.find((t) => t.type === 'JUNIOR');

    const seniorTotalSupply = Number(seniorTranche?.funded || 0);
    const mezzanineTotalSupply = Number(mezzanineTranche?.funded || 0);
    const juniorTotalSupply = Number(juniorTranche?.funded || 0);

    // Generate period string
    const now = new Date();
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Create epoch distribution
    const epochDistribution = await this.epochDistributionRepository.create({
      securitizationId,
      epochId,
      period,
      remittanceAmount: totalRemittance,
      platformFees,
      reserveTopup: actualReserveTopup,
      seniorClaimable,
      mezzanineClaimable,
      juniorClaimable,
      seniorTotalSupply,
      mezzanineTotalSupply,
      juniorTotalSupply,
    });

    // Create claim records for all token holders
    await this.createClaimRecords(epochDistribution.id, securitizationId, {
      senior: { trancheId: seniorTranche?.id || '', claimable: seniorClaimable, totalSupply: seniorTotalSupply },
      mezzanine: { trancheId: mezzanineTranche?.id || '', claimable: mezzanineClaimable, totalSupply: mezzanineTotalSupply },
      junior: { trancheId: juniorTranche?.id || '', claimable: juniorClaimable, totalSupply: juniorTotalSupply },
    });

    return epochDistribution;
  }

  private async createClaimRecords(
    epochDistributionId: string,
    securitizationId: string,
    trancheData: {
      senior: { trancheId: string; claimable: number; totalSupply: number };
      mezzanine: { trancheId: string; claimable: number; totalSupply: number };
      junior: { trancheId: string; claimable: number; totalSupply: number };
    }
  ) {
    // Get all active subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: {
        securitizationId,
        status: { in: ['CONFIRMED', 'ACTIVE'] },
      },
      include: {
        user: true,
      },
    });

    // Group by tranche and address
    const claimsByTranche: Record<string, Record<string, { amount: number; userId?: string }>> = {};

    for (const sub of subscriptions) {
      const trancheId = sub.trancheId;
      const address = sub.address;
      const balance = Number(sub.tokenBalance || sub.amount);

      if (!claimsByTranche[trancheId]) {
        claimsByTranche[trancheId] = {};
      }

      if (!claimsByTranche[trancheId][address]) {
        claimsByTranche[trancheId][address] = { amount: 0, userId: sub.userId };
      }

      claimsByTranche[trancheId][address].amount += balance;
    }

    // Create claim records
    const claimPromises: Promise<unknown>[] = [];

    // Senior claims
    if (trancheData.senior.trancheId && trancheData.senior.totalSupply > 0) {
      for (const [address, data] of Object.entries(claimsByTranche[trancheData.senior.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.senior.totalSupply) * trancheData.senior.claimable;
        claimPromises.push(
          prisma.claim.create({
            data: {
              epochDistributionId,
              securitizationId,
              trancheId: trancheData.senior.trancheId,
              address,
              userId: data.userId,
              claimableAmount: proRataShare,
              tokenBalance: data.amount,
            },
          })
        );
      }
    }

    // Mezzanine claims
    if (trancheData.mezzanine.trancheId && trancheData.mezzanine.totalSupply > 0) {
      for (const [address, data] of Object.entries(claimsByTranche[trancheData.mezzanine.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.mezzanine.totalSupply) * trancheData.mezzanine.claimable;
        claimPromises.push(
          prisma.claim.create({
            data: {
              epochDistributionId,
              securitizationId,
              trancheId: trancheData.mezzanine.trancheId,
              address,
              userId: data.userId,
              claimableAmount: proRataShare,
              tokenBalance: data.amount,
            },
          })
        );
      }
    }

    // Junior claims
    if (trancheData.junior.trancheId && trancheData.junior.totalSupply > 0) {
      for (const [address, data] of Object.entries(claimsByTranche[trancheData.junior.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.junior.totalSupply) * trancheData.junior.claimable;
        claimPromises.push(
          prisma.claim.create({
            data: {
              epochDistributionId,
              securitizationId,
              trancheId: trancheData.junior.trancheId,
              address,
              userId: data.userId,
              claimableAmount: proRataShare,
              tokenBalance: data.amount,
            },
          })
        );
      }
    }

    await Promise.all(claimPromises);
  }

  async getEpoch(securitizationId: string, epochId: number) {
    return this.epochDistributionRepository.findByEpoch(securitizationId, epochId);
  }

  async getEpochs(securitizationId: string) {
    try {
      return await this.epochDistributionRepository.findBySecuritizationId(securitizationId);
    } catch (error: unknown) {
      // If model doesn't exist or table doesn't exist, return empty array
      if (error instanceof Error && (error.message?.includes('findMany') || error.message?.includes('undefined'))) {
        return [];
      }
      throw error;
    }
  }
}
