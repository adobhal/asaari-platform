import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class RemittanceRepository extends BaseRepository<
  Prisma.RemittanceGetPayload<{}>,
  Prisma.RemittanceCreateInput,
  Prisma.RemittanceUpdateInput,
  Prisma.RemittanceWhereInput
> {
  constructor() {
    super('remittances');
  }

  async findBySecuritizationId(securitizationId: string) {
    return prisma.remittances.findMany({
      where: { securitizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByPoolId(poolId: string) {
    return prisma.remittances.findMany({
      where: { poolId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTotalRemittance(securitizationId: string): Promise<number> {
    const result = await prisma.remittances.aggregate({
      where: { securitizationId },
      _sum: {
        amount: true,
      },
    });
    return Number(result._sum.amount || 0);
  }

  async getRemittanceByPeriod(securitizationId: string, period: string) {
    return prisma.remittances.findMany({
      where: {
        securitizationId,
        period,
      },
    });
  }
}
