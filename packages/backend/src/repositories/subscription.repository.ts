import { Subscription, Prisma, SubscriptionStatus } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';
import { ValidationError } from '../utils/errors.js';
import { toNumber } from '../utils/decimal.js';

export type SubscriptionWithRelations = Subscription & {
  user: { id: string; email: string };
  securitization: { id: string; name: string };
  tranche: { id: string; type: string; capital: Prisma.Decimal };
};

export class SubscriptionRepository extends BaseRepository<
  Subscription,
  Prisma.SubscriptionCreateInput,
  Prisma.SubscriptionUpdateInput,
  Prisma.SubscriptionWhereInput
> {
  constructor() {
    super('subscription');
  }

  async findByIdWithRelations(id: string): Promise<SubscriptionWithRelations | null> {
    return prisma.subscription.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
        securitization: {
          select: {
            id: true,
            name: true,
          },
        },
        tranche: {
          select: {
            id: true,
            type: true,
            capital: true,
          },
        },
      },
    }) as Promise<SubscriptionWithRelations | null>;
  }

  async findManyWithFilters(params: {
    userId?: string;
    securitizationId?: string;
    trancheId?: string;
    status?: string;
    skip?: number;
    take?: number;
  }): Promise<SubscriptionWithRelations[]> {
    const where: Prisma.SubscriptionWhereInput = {};

    if (params.userId) {
      where.userId = params.userId;
    }
    if (params.securitizationId) {
      where.securitizationId = params.securitizationId;
    }
    if (params.trancheId) {
      where.trancheId = params.trancheId;
    }
    if (params.status) {
      // Validate status is a valid enum value
      const validStatuses = Object.values(SubscriptionStatus);
      if (validStatuses.includes(params.status as SubscriptionStatus)) {
        where.status = params.status as SubscriptionStatus;
      } else {
        throw new ValidationError(`Invalid subscription status: ${params.status}`);
      }
    }

    return prisma.subscription.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
        securitization: {
          select: {
            id: true,
            name: true,
          },
        },
        tranche: {
          select: {
            id: true,
            type: true,
            capital: true,
          },
        },
      },
      skip: params.skip,
      take: params.take,
      orderBy: { createdAt: 'desc' },
    }) as Promise<SubscriptionWithRelations[]>;
  }

  async getTrancheTotalFunded(trancheId: string): Promise<number> {
    const result = await prisma.subscription.aggregate({
      where: {
        trancheId,
        status: {
          in: ['CONFIRMED', 'ACTIVE'],
        },
      },
      _sum: {
        amount: true,
      },
    });

    return toNumber(result._sum.amount || 0);
  }

  async checkDuplicate(
    securitizationId: string,
    trancheId: string,
    address: string
  ): Promise<boolean> {
    const existing = await prisma.subscription.findFirst({
      where: {
        securitizationId,
        trancheId,
        address,
      },
    });

    return !!existing;
  }
}
