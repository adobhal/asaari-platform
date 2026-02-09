import { User, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { BaseRepository } from './base.repository.js';

export class UserRepository extends BaseRepository<
  User,
  Prisma.UserCreateInput,
  Prisma.UserUpdateInput,
  Prisma.UserWhereInput
> {
  constructor() {
    super('user');
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async findByIdWithRelations(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
      include: {
        pools: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        subscriptions: {
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
    });
  }
}
