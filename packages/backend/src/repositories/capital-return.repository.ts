import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class CapitalReturnRepository extends BaseRepository<
  Prisma.CapitalReturnGetPayload<{}>,
  Prisma.CapitalReturnCreateInput,
  Prisma.CapitalReturnUpdateInput,
  Prisma.CapitalReturnWhereInput
> {
  constructor() {
    super('capitalReturn');
  }

  async findBySecuritizationId(securitizationId: string) {
    return prisma.capitalReturn.findUnique({
      where: { securitizationId },
      include: {
        capitalReturnClaims: true,
      },
    });
  }
}
