import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class ReserveRepository extends BaseRepository<
  Prisma.ReserveGetPayload<{}>,
  Prisma.ReserveCreateInput,
  Prisma.ReserveUpdateInput,
  Prisma.ReserveWhereInput
> {
  constructor() {
    super('reserve');
  }

  async findBySecuritizationId(securitizationId: string) {
    return prisma.reserve.findUnique({
      where: { securitizationId },
    });
  }

  async getOrCreate(securitizationId: string) {
    let reserve = await prisma.reserve.findUnique({
      where: { securitizationId },
    });

    if (!reserve) {
      reserve = await prisma.reserve.create({
        data: {
          securitizationId,
          balance: 0,
          totalTopups: 0,
          totalDrawdowns: 0,
        },
      });
    }

    return reserve;
  }

  async topUp(securitizationId: string, amount: number) {
    return prisma.reserve.update({
      where: { securitizationId },
      data: {
        balance: { increment: amount },
        totalTopups: { increment: amount },
        lastTopupAt: new Date(),
      },
    });
  }

  async drawdown(securitizationId: string, amount: number) {
    const reserve = await prisma.reserve.findUnique({
      where: { securitizationId },
    });

    if (!reserve) {
      throw new Error('Reserve not found');
    }

    const availableBalance = Number(reserve.balance);
    const drawdownAmount = Math.min(amount, availableBalance);

    return prisma.reserve.update({
      where: { securitizationId },
      data: {
        balance: { decrement: drawdownAmount },
        totalDrawdowns: { increment: drawdownAmount },
        lastDrawdownAt: new Date(),
      },
    });
  }
}
