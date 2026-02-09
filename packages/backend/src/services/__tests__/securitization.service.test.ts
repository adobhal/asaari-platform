import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SecuritizationService } from '../securitization.service.js';
import { NotFoundError, ValidationError } from '../../utils/errors.js';

// Mock dependencies
vi.mock('../../repositories/securitization.repository.js', () => ({
  SecuritizationRepository: vi.fn().mockImplementation(() => ({
    findByIdWithRelations: vi.fn(),
  })),
}));

vi.mock('../../repositories/pool.repository.js', () => ({
  PoolRepository: vi.fn().mockImplementation(() => ({
    findById: vi.fn(),
  })),
}));

vi.mock('../../config/database.js', () => ({
  prisma: {
    $transaction: vi.fn(),
  },
}));

describe('SecuritizationService', () => {
  const mockUserId = 'user_123';
  const mockPoolId = 'pool_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSecuritization', () => {
    const validData = {
      poolId: mockPoolId,
      name: 'Test Securitization',
      description: 'Test Description',
      seniorCapital: 8000,
      mezzanineCapital: 1500,
      juniorCapital: 500,
      seniorCouponBps: 400,
      mezzanineCouponBps: 800,
      reserveTopupPct: 0.05,
      reserveCapPct: 0.10,
    };

    it('should create securitization successfully', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: mockUserId,
        totalPrincipal: { toNumber: () => 10000 } as any,
        loans: [{ id: 'loan_1' }],
      };

      const { prisma } = await import('../../config/database.js');
      const { SecuritizationRepository } = await import('../../repositories/securitization.repository.js');

      const mockSecuritizationRepo = {
        findByIdWithRelations: vi.fn().mockResolvedValue({
          id: 'sec_123',
          ...validData,
          status: 'DRAFT',
        }),
      };

      vi.mocked(SecuritizationRepository).mockImplementation(() => mockSecuritizationRepo as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
          securitization: {
            create: vi.fn().mockResolvedValue({
              id: 'sec_123',
              ...validData,
              status: 'DRAFT',
            }),
          },
          tranche: {
            createMany: vi.fn().mockResolvedValue({ count: 3 }),
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      const result = await testService.createSecuritization(mockUserId, validData);

      expect(result).toBeDefined();
    });

    it('should throw NotFoundError if pool does not exist', async () => {
      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await expect(testService.createSecuritization(mockUserId, validData)).rejects.toThrow(
        NotFoundError
      );
    });

    it('should throw ValidationError if user does not own pool', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: 'other_user',
        totalPrincipal: 10000,
        loans: [],
      };

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await expect(testService.createSecuritization(mockUserId, validData)).rejects.toThrow(
        ValidationError
      );
    });

    it('should throw ValidationError if pool has no loans', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: mockUserId,
        totalPrincipal: 10000,
        loans: [], // No loans
      };

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await expect(testService.createSecuritization(mockUserId, validData)).rejects.toThrow(
        ValidationError
      );
    });

    it('should throw ValidationError if total capital exceeds pool principal', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: mockUserId,
        totalPrincipal: 5000, // Less than total capital (10000)
        loans: [{ id: 'loan_1' }],
      };

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await expect(testService.createSecuritization(mockUserId, validData)).rejects.toThrow(
        ValidationError
      );
    });

    it('should create all three tranches (SENIOR, MEZZANINE, JUNIOR)', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: mockUserId,
        totalPrincipal: 10000,
        loans: [{ id: 'loan_1' }],
      };

      const { prisma } = await import('../../config/database.js');
      const createManySpy = vi.fn().mockResolvedValue({ count: 3 });
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
          securitization: {
            create: vi.fn().mockResolvedValue({
              id: 'sec_123',
              ...validData,
            }),
          },
          tranche: {
            createMany: createManySpy,
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await testService.createSecuritization(mockUserId, validData);

      expect(createManySpy).toHaveBeenCalled();
      const createManyCall = createManySpy.mock.calls[0][0];
      expect(createManyCall.data).toHaveLength(3);
      expect(createManyCall.data[0].type).toBe('SENIOR');
      expect(createManyCall.data[1].type).toBe('MEZZANINE');
      expect(createManyCall.data[2].type).toBe('JUNIOR');
    });

    it('should set junior tranche couponBps to 0', async () => {
      const mockPool = {
        id: mockPoolId,
        originatorId: mockUserId,
        totalPrincipal: 10000,
        loans: [{ id: 'loan_1' }],
      };

      const { prisma } = await import('../../config/database.js');
      const createManySpy = vi.fn().mockResolvedValue({ count: 3 });
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          pool: {
            findUnique: vi.fn().mockResolvedValue(mockPool),
          },
          securitization: {
            create: vi.fn().mockResolvedValue({
              id: 'sec_123',
              ...validData,
            }),
          },
          tranche: {
            createMany: createManySpy,
          },
        };
        return callback(tx);
      });

      const testService = new SecuritizationService();
      await testService.createSecuritization(mockUserId, validData);

      const createManyCall = createManySpy.mock.calls[0][0];
      const juniorTranche = createManyCall.data.find((t: any) => t.type === 'JUNIOR');
      expect(juniorTranche.couponBps).toBe(0);
    });
  });
});
