import { PrismaClient, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';

/**
 * Base repository with common CRUD operations
 * Provides a clean abstraction over Prisma
 */
export abstract class BaseRepository<T, CreateInput, UpdateInput, WhereInput> {
  protected prisma: PrismaClient;
  protected model: string;

  constructor(model: string) {
    this.prisma = prisma;
    this.model = model;
  }

  async findById(id: string): Promise<T | null> {
    return (this.prisma[this.model as keyof PrismaClient] as any).findUnique({
      where: { id },
    });
  }

  async findMany(where?: WhereInput): Promise<T[]> {
    return (this.prisma[this.model as keyof PrismaClient] as any).findMany({
      where,
    });
  }

  async findFirst(where: WhereInput): Promise<T | null> {
    return (this.prisma[this.model as keyof PrismaClient] as any).findFirst({
      where,
    });
  }

  async create(data: CreateInput): Promise<T> {
    return (this.prisma[this.model as keyof PrismaClient] as any).create({
      data,
    });
  }

  async update(id: string, data: UpdateInput): Promise<T> {
    return (this.prisma[this.model as keyof PrismaClient] as any).update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<T> {
    return (this.prisma[this.model as keyof PrismaClient] as any).delete({
      where: { id },
    });
  }

  async count(where?: WhereInput): Promise<number> {
    return (this.prisma[this.model as keyof PrismaClient] as any).count({
      where,
    });
  }
}
