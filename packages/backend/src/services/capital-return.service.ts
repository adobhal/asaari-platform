import { CapitalReturnRepository } from '../repositories/capital-return.repository.js';
import { SecuritizationRepository } from '../repositories/securitization.repository.js';
import { SubscriptionRepository } from '../repositories/subscription.repository.js';
import { prisma } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export class CapitalReturnService {
  private capitalReturnRepository: CapitalReturnRepository;
  private securitizationRepository: SecuritizationRepository;
  private subscriptionRepository: SubscriptionRepository;

  constructor() {
    this.capitalReturnRepository = new CapitalReturnRepository();
    this.securitizationRepository = new SecuritizationRepository();
    this.subscriptionRepository = new SubscriptionRepository();
  }

  async calculateCapitalReturn(securitizationId: string) {
    const securitization = await this.securitizationRepository.findById(securitizationId);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    if (securitization.status !== 'MATURED' && securitization.status !== 'CLOSED') {
      throw new ValidationError('Securitization must be MATURED or CLOSED for capital return');
    }

    // Check if capital return already calculated
    const existing = await prisma.capitalReturn.findUnique({
      where: { securitizationId },
    });

    if (existing && Number(existing.seniorReturn) > 0) {
      throw new ValidationError('Capital return already calculated');
    }

    // Get tranches
    const tranches = await prisma.tranche.findMany({
      where: { securitizationId },
    });

    const seniorTranche = tranches.find((t) => t.type === 'SENIOR');
    const mezzanineTranche = tranches.find((t) => t.type === 'MEZZANINE');
    const juniorTranche = tranches.find((t) => t.type === 'JUNIOR');

    const seniorCapital = Number(securitization.seniorCapital);
    const mezzanineCapital = Number(securitization.mezzanineCapital);
    const juniorCapital = Number(securitization.juniorCapital);
    const totalPrincipal = seniorCapital + mezzanineCapital + juniorCapital;

    // Calculate returns (typically 100% of capital, but can be adjusted based on pool performance)
    // For now, assume full capital return
    const seniorReturn = seniorCapital;
    const mezzanineReturn = mezzanineCapital;
    const juniorReturn = juniorCapital;

    // Create or update capital return record
    const capitalReturn = await prisma.capitalReturn.upsert({
      where: { securitizationId },
      update: {
        seniorReturn,
        mezzanineReturn,
        juniorReturn,
        totalPrincipal,
      },
      create: {
        securitizationId,
        seniorReturn,
        mezzanineReturn,
        juniorReturn,
        totalPrincipal,
      },
    });

    // Create claim records for all token holders
    await this.createCapitalReturnClaims(capitalReturn.id, securitizationId, {
      senior: { trancheId: seniorTranche?.id || '', return: seniorReturn, capital: seniorCapital },
      mezzanine: { trancheId: mezzanineTranche?.id || '', return: mezzanineReturn, capital: mezzanineCapital },
      junior: { trancheId: juniorTranche?.id || '', return: juniorReturn, capital: juniorCapital },
    });

    return capitalReturn;
  }

  private async createCapitalReturnClaims(
    capitalReturnId: string,
    securitizationId: string,
    trancheData: {
      senior: { trancheId: string; return: number; capital: number };
      mezzanine: { trancheId: string; return: number; capital: number };
      junior: { trancheId: string; return: number; capital: number };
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
    const balancesByTranche: Record<string, Record<string, { amount: number; userId?: string }>> = {};

    for (const sub of subscriptions) {
      const trancheId = sub.trancheId;
      const address = sub.address;
      const balance = Number(sub.tokenBalance || sub.amount);

      if (!balancesByTranche[trancheId]) {
        balancesByTranche[trancheId] = {};
      }

      if (!balancesByTranche[trancheId][address]) {
        balancesByTranche[trancheId][address] = { amount: 0, userId: sub.userId };
      }

      balancesByTranche[trancheId][address].amount += balance;
    }

    // Create claim records
    const claimPromises: Promise<any>[] = [];

    // Senior claims
    if (trancheData.senior.trancheId && trancheData.senior.capital > 0) {
      for (const [address, data] of Object.entries(balancesByTranche[trancheData.senior.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.senior.capital) * trancheData.senior.return;
        claimPromises.push(
          prisma.capitalReturnClaim.create({
            data: {
              capitalReturnId,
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
    if (trancheData.mezzanine.trancheId && trancheData.mezzanine.capital > 0) {
      for (const [address, data] of Object.entries(balancesByTranche[trancheData.mezzanine.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.mezzanine.capital) * trancheData.mezzanine.return;
        claimPromises.push(
          prisma.capitalReturnClaim.create({
            data: {
              capitalReturnId,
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
    if (trancheData.junior.trancheId && trancheData.junior.capital > 0) {
      for (const [address, data] of Object.entries(balancesByTranche[trancheData.junior.trancheId] || {})) {
        const proRataShare = (data.amount / trancheData.junior.capital) * trancheData.junior.return;
        claimPromises.push(
          prisma.capitalReturnClaim.create({
            data: {
              capitalReturnId,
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

  async getCapitalReturn(securitizationId: string) {
    return prisma.capitalReturn.findUnique({
      where: { securitizationId },
      include: {
        capitalReturnClaims: true,
      },
    });
  }

  async claimCapitalReturn(
    securitizationId: string,
    trancheId: string,
    address: string,
    userId?: string
  ) {
    const capitalReturn = await prisma.capitalReturn.findUnique({
      where: { securitizationId },
    });

    if (!capitalReturn) {
      throw new NotFoundError('Capital return');
    }

    const claim = await prisma.capitalReturnClaim.findUnique({
      where: {
        capitalReturnId_trancheId_address: {
          capitalReturnId: capitalReturn.id,
          trancheId,
          address,
        },
      },
    });

    if (!claim) {
      throw new NotFoundError('Capital return claim');
    }

    const claimableAmount = Number(claim.claimableAmount);
    const alreadyClaimed = Number(claim.claimedAmount || 0);
    const remainingClaimable = claimableAmount - alreadyClaimed;

    if (remainingClaimable <= 0) {
      throw new ValidationError('No remaining claimable amount');
    }

    // Record the claim
    await prisma.capitalReturnClaim.update({
      where: {
        capitalReturnId_trancheId_address: {
          capitalReturnId: capitalReturn.id,
          trancheId,
          address,
        },
      },
      data: {
        claimedAmount: { increment: remainingClaimable },
        claimedAt: new Date(),
        userId,
      },
    });

    return {
      claimableAmount: remainingClaimable,
      totalClaimable: claimableAmount,
      previouslyClaimed: alreadyClaimed,
    };
  }
}
