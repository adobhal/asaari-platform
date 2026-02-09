import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class EpochDistributionRepository extends BaseRepository<
  Prisma.EpochDistributionGetPayload<{}>,
  Prisma.EpochDistributionCreateInput,
  Prisma.EpochDistributionUpdateInput,
  Prisma.EpochDistributionWhereInput
> {
  constructor() {
    super('epochDistribution');
  }

  async findBySecuritizationId(securitizationId: string) {
    return prisma.epochDistribution.findMany({
      where: { securitizationId },
      orderBy: { epochId: 'desc' },
      include: {
        claims: true,
      },
    });
  }

  async findByEpoch(securitizationId: string, epochId: number) {
    return prisma.epochDistribution.findUnique({
      where: {
        securitizationId_epochId: {
          securitizationId,
          epochId,
        },
      },
      include: {
        claims: true,
      },
    });
  }

  async getLatestEpoch(securitizationId: string): Promise<number> {
    const latest = await prisma.epochDistribution.findFirst({
      where: { securitizationId },
      orderBy: { epochId: 'desc' },
      select: { epochId: true },
    });
    return latest?.epochId || 0;
  }

  async getNextEpochId(securitizationId: string): Promise<number> {
    const latestEpoch = await this.getLatestEpoch(securitizationId);
    return latestEpoch + 1;
  }
}
