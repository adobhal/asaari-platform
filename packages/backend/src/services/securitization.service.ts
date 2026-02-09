import { SecuritizationStatus } from '@prisma/client';
import { SecuritizationRepository } from '../repositories/securitization.repository.js';
import { PoolRepository } from '../repositories/pool.repository.js';
import { generateSecuritizationId, generateTrancheId } from '../utils/id-generator.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { CreateSecuritizationDto } from '../dto/securitization.dto.js';
import { prisma } from '../config/database.js';
import { withTransaction } from '../utils/transaction.js';
import { toNumber } from '../utils/decimal.js';

export class SecuritizationService {
  private securitizationRepository: SecuritizationRepository;
  private poolRepository: PoolRepository;

  constructor() {
    this.securitizationRepository = new SecuritizationRepository();
    this.poolRepository = new PoolRepository();
  }

  async createSecuritization(userId: string, data: CreateSecuritizationDto) {
    return withTransaction(async (tx) => {
      // Validate pool exists and user owns it
      const pool = await tx.pool.findUnique({
        where: { id: data.poolId },
        include: { loans: true },
      });

      if (!pool) {
        throw new NotFoundError('Pool');
      }

      if (pool.originatorId !== userId) {
        throw new ValidationError('You can only create securitizations for your own pools');
      }

      if (pool.loans.length === 0) {
        throw new ValidationError('Pool must have at least one loan');
      }

      // Validate capital structure using Decimal for precision
      const totalCapital = data.seniorCapital + data.mezzanineCapital + data.juniorCapital;
      const poolPrincipal = toNumber(pool.totalPrincipal);

      if (totalCapital > poolPrincipal) {
        throw new ValidationError(
          `Total capital (${totalCapital}) cannot exceed pool principal (${poolPrincipal})`
        );
      }

      // Create securitization
      const securitization = await tx.securitization.create({
        data: {
          id: generateSecuritizationId(),
          poolId: data.poolId,
          name: data.name,
          description: data.description,
          status: 'DRAFT',
          seniorCapital: data.seniorCapital,
          mezzanineCapital: data.mezzanineCapital,
          juniorCapital: data.juniorCapital,
          seniorCouponBps: data.seniorCouponBps,
          mezzanineCouponBps: data.mezzanineCouponBps,
          reserveTopupPct: data.reserveTopupPct,
          reserveCapPct: data.reserveCapPct,
          openDate: data.openDate ? new Date(data.openDate) : null,
          closeDate: data.closeDate ? new Date(data.closeDate) : null,
          maturityDate: data.maturityDate ? new Date(data.maturityDate) : null,
        },
      });

      // Create tranches
      await tx.tranche.createMany({
        data: [
          {
            id: generateTrancheId(),
            securitizationId: securitization.id,
            type: 'SENIOR',
            capital: data.seniorCapital,
            couponBps: data.seniorCouponBps,
            minSubscription: data.minSubscription,
            maxSubscription: data.maxSubscription,
            tokenSymbol: `${securitization.id.substring(0, 8)}-SENIOR`,
            tokenName: `${data.name} - Senior Tranche`,
          },
          {
            id: generateTrancheId(),
            securitizationId: securitization.id,
            type: 'MEZZANINE',
            capital: data.mezzanineCapital,
            couponBps: data.mezzanineCouponBps,
            minSubscription: data.minSubscription,
            maxSubscription: data.maxSubscription,
            tokenSymbol: `${securitization.id.substring(0, 8)}-MEZZ`,
            tokenName: `${data.name} - Mezzanine Tranche`,
          },
          {
            id: generateTrancheId(),
            securitizationId: securitization.id,
            type: 'JUNIOR',
            capital: data.juniorCapital,
            couponBps: 0, // Junior typically doesn't have fixed coupon
            minSubscription: data.minSubscription,
            maxSubscription: data.maxSubscription,
            tokenSymbol: `${securitization.id.substring(0, 8)}-JUNIOR`,
            tokenName: `${data.name} - Junior Tranche`,
          },
        ],
      });

      return this.securitizationRepository.findByIdWithRelations(securitization.id);
    });
  }

  async getSecuritizationById(id: string, userId?: string, userRole?: string) {
    const securitization = await this.securitizationRepository.findByIdWithRelations(id);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    // PLATFORM_ADMIN can see all securitizations
    if (userRole === 'PLATFORM_ADMIN') {
      return securitization;
    }

    // Check access
    const pool = await this.poolRepository.findById(securitization.poolId);
    if (userId && pool && pool.originatorId !== userId && !securitization.marketplaceVisible) {
      throw new NotFoundError('Securitization');
    }

    return securitization;
  }

  async listSecuritizations(params: {
    userId?: string;
    userRole?: string;
    poolId?: string;
    status?: string;
    marketplaceVisible?: boolean;
    skip?: number;
    take?: number;
  }) {
    // PLATFORM_ADMIN can see all securitizations
    if (params.userRole === 'PLATFORM_ADMIN') {
      return this.securitizationRepository.findManyWithFilters({
        poolId: params.poolId,
        status: params.status,
        marketplaceVisible: params.marketplaceVisible,
        skip: params.skip,
        take: params.take || 20,
      });
    }

    // If userId provided, filter by pool ownership or marketplace visibility
    if (params.userId) {
      const pools = await this.poolRepository.findMany({
        originatorId: params.userId,
      } as any);

      const poolIds = pools.map((p) => p.id);
      
      // Get own securitizations or marketplace visible ones
      return this.securitizationRepository.findManyWithFilters({
        poolId: params.poolId,
        status: params.status,
        marketplaceVisible: params.marketplaceVisible ?? (poolIds.length === 0 ? true : undefined),
        skip: params.skip,
        take: params.take || 20,
      });
    }

    return this.securitizationRepository.findManyWithFilters({
      poolId: params.poolId,
      status: params.status,
      marketplaceVisible: params.marketplaceVisible,
      skip: params.skip,
      take: params.take || 20,
    });
  }

  async updateSecuritizationStatus(
    id: string,
    userId: string,
    status: SecuritizationStatus,
    userRole?: string
  ) {
    const securitization = await this.securitizationRepository.findById(id);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    // PLATFORM_ADMIN can update any securitization
    if (userRole !== 'PLATFORM_ADMIN') {
      // Check ownership
      const pool = await this.poolRepository.findById(securitization.poolId);
      if (!pool || pool.originatorId !== userId) {
        throw new ValidationError('You can only update your own securitizations');
      }
    }

    const updated = await prisma.securitization.update({
      where: { id },
      data: { status },
    });

    return this.securitizationRepository.findByIdWithRelations(updated.id);
  }

  async connectToMarketplace(id: string, userId: string, userRole?: string) {
    const securitization = await this.securitizationRepository.findById(id);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    // Get pool for marketplace visibility update
    const pool = await this.poolRepository.findById(securitization.poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // PLATFORM_ADMIN can connect any securitization to marketplace
    if (userRole !== 'PLATFORM_ADMIN') {
      // Check ownership
      if (pool.originatorId !== userId) {
        throw new ValidationError('You can only connect your own securitizations to marketplace');
      }
    }

    // Also make pool visible
    await prisma.pool.update({
      where: { id: pool.id },
      data: { marketplaceVisible: true },
    });

    const updated = await prisma.securitization.update({
      where: { id },
      data: { marketplaceVisible: true },
    });

    return this.securitizationRepository.findByIdWithRelations(updated.id);
  }
}
