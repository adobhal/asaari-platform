import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class ClaimRepository extends BaseRepository<
  Prisma.ClaimGetPayload<{}>,
  Prisma.ClaimCreateInput,
  Prisma.ClaimUpdateInput,
  Prisma.ClaimWhereInput
> {
  constructor() {
    super('claim');
  }

  async findByEpochDistribution(epochDistributionId: string) {
    return prisma.claim.findMany({
      where: { epochDistributionId },
    });
  }

  async findByAddress(address: string) {
    return prisma.claim.findMany({
      where: { address },
      include: {
        epochDistribution: true,
        tranche: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(userId: string) {
    return prisma.claim.findMany({
      where: { userId },
      include: {
        epochDistribution: true,
        tranche: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findClaim(
    epochDistributionId: string,
    trancheId: string,
    address: string
  ) {
    return prisma.claim.findUnique({
      where: {
        epochDistributionId_trancheId_address: {
          epochDistributionId,
          trancheId,
          address,
        },
      },
    });
  }

  async recordClaim(
    epochDistributionId: string,
    trancheId: string,
    address: string,
    claimedAmount: number,
    userId?: string
  ) {
    return prisma.claim.update({
      where: {
        epochDistributionId_trancheId_address: {
          epochDistributionId,
          trancheId,
          address,
        },
      },
      data: {
        claimedAmount: { increment: claimedAmount },
        claimedAt: new Date(),
        userId,
      },
    });
  }
}
