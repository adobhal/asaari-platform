import { Securitization, Prisma, SecuritizationStatus } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';
import { ValidationError } from '../utils/errors.js';
import { toNumber } from '../utils/decimal.js';

export type SecuritizationWithRelations = Securitization & {
  pool: { id: string; name: string; totalPrincipal: Prisma.Decimal };
  tranches: Array<{
    id: string;
    type: string;
    capital: Prisma.Decimal;
    funded: Prisma.Decimal;
    couponBps: number;
    tokenSymbol: string | null;
    tokenName: string | null;
    isFullyFunded: boolean;
    minSubscription: Prisma.Decimal | null;
    maxSubscription: Prisma.Decimal | null;
  }>;
  _count: { subscriptions: number };
};

export class SecuritizationRepository extends BaseRepository<
  Securitization,
  Prisma.SecuritizationCreateInput,
  Prisma.SecuritizationUpdateInput,
  Prisma.SecuritizationWhereInput
> {
  constructor() {
    super('securitization');
  }

  async findByIdWithRelations(id: string): Promise<SecuritizationWithRelations | null> {
    return prisma.securitization.findUnique({
      where: { id },
      include: {
        pool: {
          select: {
            id: true,
            name: true,
            totalPrincipal: true,
          },
        },
        tranches: {
          select: {
            id: true,
            type: true,
            capital: true,
            funded: true,
            couponBps: true,
            tokenSymbol: true,
            tokenName: true,
            isFullyFunded: true,
            minSubscription: true,
            maxSubscription: true,
          },
        },
        _count: {
          select: {
            subscriptions: true,
          },
        },
      },
    }) as Promise<SecuritizationWithRelations | null>;
  }

  async findManyWithFilters(params: {
    poolId?: string;
    status?: string;
    marketplaceVisible?: boolean;
    skip?: number;
    take?: number;
  }): Promise<SecuritizationWithRelations[]> {
    const where: Prisma.SecuritizationWhereInput = {};

    if (params.poolId) {
      where.poolId = params.poolId;
    }
    if (params.status) {
      // Validate status is a valid enum value
      const validStatuses = Object.values(SecuritizationStatus);
      if (validStatuses.includes(params.status as SecuritizationStatus)) {
        where.status = params.status as SecuritizationStatus;
      } else {
        throw new ValidationError(`Invalid securitization status: ${params.status}`);
      }
    }
    if (params.marketplaceVisible !== undefined) {
      where.marketplaceVisible = params.marketplaceVisible;
    }

    return prisma.securitization.findMany({
      where,
      include: {
        pool: {
          select: {
            id: true,
            name: true,
            totalPrincipal: true,
          },
        },
        tranches: {
          select: {
            id: true,
            type: true,
            capital: true,
            funded: true,
            couponBps: true,
            tokenSymbol: true,
            tokenName: true,
            isFullyFunded: true,
            minSubscription: true,
            maxSubscription: true,
          },
        },
        _count: {
          select: {
            subscriptions: true,
          },
        },
      },
      skip: params.skip,
      take: params.take,
      orderBy: { createdAt: 'desc' },
    }) as Promise<SecuritizationWithRelations[]>;
  }

  async updateFundingStatus(id: string): Promise<void> {
    const securitization = await prisma.securitization.findUnique({
      where: { id },
      include: {
        tranches: true,
      },
    });

    if (!securitization) {
      return;
    }

    const seniorFunded = toNumber(securitization.tranches.find((t) => t.type === 'SENIOR')?.funded || 0);
    const mezzanineFunded = toNumber(securitization.tranches.find((t) => t.type === 'MEZZANINE')?.funded || 0);
    const juniorFunded = toNumber(securitization.tranches.find((t) => t.type === 'JUNIOR')?.funded || 0);

    const isFullyFunded =
      securitization.tranches.every((t) => t.isFullyFunded);

    await prisma.securitization.update({
      where: { id },
      data: {
        seniorFunded,
        mezzanineFunded,
        juniorFunded,
        isFullyFunded,
        status: isFullyFunded ? 'FUNDED' : securitization.status,
      },
    });
  }
}
