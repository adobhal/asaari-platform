import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class WhitelistRepository extends BaseRepository<
  Prisma.WhitelistGetPayload<{}>,
  Prisma.WhitelistCreateInput,
  Prisma.WhitelistUpdateInput,
  Prisma.WhitelistWhereInput
> {
  constructor() {
    super('whitelist');
  }

  async findByPoolId(poolId: string) {
    return prisma.whitelist.findMany({
      where: { poolId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async isWhitelisted(poolId: string, address: string): Promise<boolean> {
    const whitelist = await prisma.whitelist.findUnique({
      where: {
        poolId_address: {
          poolId,
          address,
        },
      },
    });
    return !!whitelist;
  }

  async addToWhitelist(poolId: string, address: string, addedBy?: string) {
    return prisma.whitelist.upsert({
      where: {
        poolId_address: {
          poolId,
          address,
        },
      },
      update: {},
      create: {
        poolId,
        address,
        addedBy,
      },
    });
  }

  async removeFromWhitelist(poolId: string, address: string) {
    return prisma.whitelist.delete({
      where: {
        poolId_address: {
          poolId,
          address,
        },
      },
    });
  }
}
