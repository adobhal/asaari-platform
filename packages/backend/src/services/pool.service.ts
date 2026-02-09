import { PoolStatus } from '@prisma/client';
import { PoolRepository } from '../repositories/pool.repository.js';
import { generatePoolId } from '../utils/id-generator.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { CreatePoolDto, UpdatePoolDto, UploadLoansDto } from '../dto/pool.dto.js';
import { prisma } from '../config/database.js';
import { withTransaction } from '../utils/transaction.js';

export class PoolService {
  private poolRepository: PoolRepository;

  constructor() {
    this.poolRepository = new PoolRepository();
  }

  async createPool(userId: string, data: CreatePoolDto) {
    return withTransaction(async (tx) => {
      const pool = await tx.pool.create({
        data: {
          id: generatePoolId(),
          name: data.name,
          description: data.description,
          originatorId: userId,
          originatorAddress: data.originatorAddress,
          status: 'DRAFT',
          collateralType: data.collateralType,
          tags: data.tags,
          metadata: data.metadata,
        },
      });

      // Use the transaction client to fetch with relations
      const poolWithRelations = await tx.pool.findUnique({
        where: { id: pool.id },
        include: {
          originator: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
          loans: true,
          securitizations: {
            select: {
              id: true,
            },
          },
        },
      });

      return poolWithRelations;
    });
  }

  async getPoolById(id: string, userId?: string, userRole?: string) {
    const pool = await this.poolRepository.findByIdWithRelations(id);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // PLATFORM_ADMIN can see all pools
    if (userRole === 'PLATFORM_ADMIN') {
      return pool;
    }

    // Check access: users can only see their own pools unless marketplace visible
    if (userId && pool.originatorId !== userId && !pool.marketplaceVisible) {
      throw new NotFoundError('Pool');
    }

    return pool;
  }

  async listPools(params: {
    userId?: string;
    userRole?: string;
    status?: string;
    marketplaceVisible?: boolean;
    skip?: number;
    take?: number;
  }) {
    // PLATFORM_ADMIN can see all pools, others see only their own or marketplace visible
    const originatorId = params.userRole === 'PLATFORM_ADMIN' ? undefined : params.userId;
    
    return this.poolRepository.findManyWithFilters({
      originatorId,
      status: params.status,
      marketplaceVisible: params.marketplaceVisible,
      skip: params.skip,
      take: params.take || 20,
    });
  }

  async updatePool(id: string, userId: string, data: UpdatePoolDto, userRole?: string) {
    const pool = await this.poolRepository.findById(id);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // PLATFORM_ADMIN can update any pool
    if (userRole !== 'PLATFORM_ADMIN') {
      // Check ownership
      if (pool.originatorId !== userId) {
        throw new ValidationError('You can only update your own pools');
      }
    }

    // Can't update if pool has securitizations
    const securitizations = await prisma.securitization.count({
      where: { poolId: id },
    });
    if (securitizations > 0) {
      throw new ValidationError('Cannot update pool with existing securitizations');
    }

    const updated = await prisma.pool.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        originatorAddress: data.originatorAddress,
        collateralType: data.collateralType,
        tags: data.tags,
        metadata: data.metadata,
      },
    });

    return this.poolRepository.findByIdWithRelations(updated.id);
  }

  async uploadLoans(poolId: string, userId: string, data: UploadLoansDto) {
    return withTransaction(async (tx) => {
      const pool = await tx.pool.findUnique({
        where: { id: poolId },
      });

      if (!pool) {
        throw new NotFoundError('Pool');
      }

      // PLATFORM_ADMIN can upload loans to any pool
      // Note: userRole needs to be passed from route, but for now check if userId matches
      // This will be handled by the route passing userRole
      if (pool.originatorId !== userId) {
        throw new ValidationError('You can only add loans to your own pools');
      }

      // Can't add loans if pool has securitizations
      const securitizations = await tx.securitization.count({
        where: { poolId },
      });
      if (securitizations > 0) {
        throw new ValidationError('Cannot add loans to pool with existing securitizations');
      }

      // Create loans
      const loans = await Promise.all(
        data.loans.map((loan) =>
          tx.loan.create({
            data: {
              poolId,
              principal: loan.principal,
              rateBps: loan.rateBps,
              collateralSats: loan.collateralSats ? BigInt(loan.collateralSats) : null,
              ltvBps: loan.ltvBps,
              status: loan.status,
            },
          })
        )
      );

      // Update pool metrics
      await this.poolRepository.updateMetrics(poolId);

      return loans;
    });
  }

  async updatePoolStatus(id: string, userId: string, status: PoolStatus) {
    const pool = await this.poolRepository.findById(id);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Check ownership
    if (pool.originatorId !== userId) {
      throw new ValidationError('You can only update your own pools');
    }

    const updated = await prisma.pool.update({
      where: { id },
      data: { status },
    });

    return this.poolRepository.findByIdWithRelations(updated.id);
  }
}
