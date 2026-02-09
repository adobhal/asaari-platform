import { Pool, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export type PoolWithRelations = Pool & {
  originator: { id: string; email: string; role: string };
  loans: Array<{ 
    id: string; 
    principal: Prisma.Decimal; 
    rateBps: number;
    ltvBps: number | null;
    status: string;
  }>;
  _count: { loans: number; securitizations: number };
};

export class PoolRepository extends BaseRepository<
  Pool,
  Prisma.PoolCreateInput,
  Prisma.PoolUpdateInput,
  Prisma.PoolWhereInput
> {
  constructor() {
    super('pool');
  }

  async findByIdWithRelations(id: string): Promise<PoolWithRelations | null> {
    return prisma.pool.findUnique({
      where: { id },
      include: {
        originator: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        loans: {
          select: {
            id: true,
            principal: true,
            rateBps: true,
            ltvBps: true,
            status: true,
          },
        },
        _count: {
          select: {
            loans: true,
            securitizations: true,
          },
        },
      },
    }) as Promise<PoolWithRelations | null>;
  }

  async findManyWithFilters(params: {
    originatorId?: string;
    status?: string;
    marketplaceVisible?: boolean;
    skip?: number;
    take?: number;
  }): Promise<PoolWithRelations[]> {
    const where: Prisma.PoolWhereInput = {};

    if (params.originatorId) {
      where.originatorId = params.originatorId;
    }
    if (params.status) {
      where.status = params.status as any;
    }
    if (params.marketplaceVisible !== undefined) {
      where.marketplaceVisible = params.marketplaceVisible;
    }

    return prisma.pool.findMany({
      where,
      include: {
        originator: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
        loans: {
          select: {
            id: true,
            principal: true,
            rateBps: true,
            ltvBps: true,
            status: true,
          },
        },
        _count: {
          select: {
            loans: true,
            securitizations: true,
          },
        },
      },
      skip: params.skip,
      take: params.take,
      orderBy: { createdAt: 'desc' },
    }) as Promise<PoolWithRelations[]>;
  }

  async updateMetrics(id: string): Promise<void> {
    const pool = await prisma.pool.findUnique({
      where: { id },
      include: { loans: true },
    });

    if (!pool) {
      return;
    }

    const totalPrincipal = pool.loans.reduce(
      (sum, loan) => sum + Number(loan.principal),
      0
    );
    const numLoans = pool.loans.length;
    const avgLoanSize = numLoans > 0 ? totalPrincipal / numLoans : 0;

    // Weighted average rate
    const weightedSum = pool.loans.reduce(
      (sum, loan) => sum + Number(loan.principal) * loan.rateBps,
      0
    );
    const weightedAvgRate = totalPrincipal > 0 ? Math.round(weightedSum / totalPrincipal) : 0;

    // Average LTV
    const ltvSum = pool.loans.reduce(
      (sum, loan) => sum + (loan.ltvBps || 0),
      0
    );
    const avgLtv = numLoans > 0 ? ltvSum / numLoans / 10000 : null;

    await prisma.pool.update({
      where: { id },
      data: {
        totalPrincipal,
        numLoans,
        avgLoanSize,
        weightedAvgRate,
        avgLtv,
      },
    });
  }
}
