import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SubscriptionService } from '../subscription.service.js';
import { NotFoundError, ValidationError, ConflictError } from '../../utils/errors.js';
import { Decimal } from '@prisma/client/runtime/library';

// Mock dependencies
vi.mock('../../repositories/subscription.repository.js', () => ({
  SubscriptionRepository: vi.fn().mockImplementation(() => ({
    findByIdWithRelations: vi.fn(),
    checkDuplicate: vi.fn(),
  })),
}));

vi.mock('../../repositories/securitization.repository.js', () => ({
  SecuritizationRepository: vi.fn().mockImplementation(() => ({
    updateFundingStatus: vi.fn(),
  })),
}));

vi.mock('../whitelist.service.js', () => ({
  WhitelistService: vi.fn().mockImplementation(() => ({
    isWhitelisted: vi.fn(),
  })),
}));

vi.mock('../../config/database.js', () => ({
  prisma: {
    $transaction: vi.fn(),
  },
}));

describe('SubscriptionService', () => {
  const mockUserId = 'user_123';
  const mockSecuritizationId = 'sec_123';
  const mockTrancheId = 'tranche_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSubscription', () => {
    const validData = {
      securitizationId: mockSecuritizationId,
      trancheId: mockTrancheId,
      address: '0x1234567890123456789012345678901234567890', // Valid Ethereum address
      amount: 1000,
      paymentMethod: 'WIRE' as const,
    };

    it('should create subscription successfully', async () => {
      // Mock securitization exists and is OPEN
      const mockSecuritization = {
        id: mockSecuritizationId,
        status: 'OPEN',
        poolId: 'pool_123',
        tranches: [
          {
            id: mockTrancheId,
            capital: new Decimal('10000'),
            funded: new Decimal('5000'),
            isFullyFunded: false,
            minSubscription: new Decimal('100'),
            maxSubscription: new Decimal('5000'),
          },
        ],
        pool: { id: 'pool_123' },
      };

      const { prisma } = await import('../../config/database.js');
      const { SubscriptionRepository } = await import('../../repositories/subscription.repository.js');
      const { WhitelistService } = await import('../whitelist.service.js');

      const mockSubscriptionRepo = {
        findByIdWithRelations: vi.fn().mockResolvedValue({ id: 'sub_123', ...validData }),
        checkDuplicate: vi.fn().mockResolvedValue(false),
      };

      const mockWhitelistService = {
        isWhitelisted: vi.fn().mockResolvedValue(true),
      };

      vi.mocked(SubscriptionRepository).mockImplementation(() => mockSubscriptionRepo as any);
      vi.mocked(WhitelistService).mockImplementation(() => mockWhitelistService as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue(mockSecuritization),
          },
          subscription: {
            create: vi.fn().mockResolvedValue({ id: 'sub_123', ...validData }),
          },
          payment: {
            create: vi.fn().mockResolvedValue({ id: 'pay_123' }),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      const result = await testService.createSubscription(mockUserId, validData);

      expect(result).toBeDefined();
      expect(mockWhitelistService.isWhitelisted).toHaveBeenCalledWith(
        'pool_123',
        validData.address
      );
    });

    it('should throw NotFoundError if securitization does not exist', async () => {
      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.createSubscription(mockUserId, validData)).rejects.toThrow(
        NotFoundError
      );
    });

    it('should throw ValidationError if securitization is not OPEN', async () => {
      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue({
              id: mockSecuritizationId,
              status: 'FUNDED',
              poolId: 'pool_123',
              tranches: [],
            }),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.createSubscription(mockUserId, validData)).rejects.toThrow(
        ValidationError
      );
    });

    it('should throw ValidationError if address is not whitelisted', async () => {
      const { prisma } = await import('../../config/database.js');
      const { WhitelistService } = await import('../whitelist.service.js');
      const { SubscriptionRepository } = await import('../../repositories/subscription.repository.js');

      const mockWhitelistService = {
        isWhitelisted: vi.fn().mockResolvedValue(false),
      };

      const mockSubscriptionRepo = {
        checkDuplicate: vi.fn(),
      };

      vi.mocked(WhitelistService).mockImplementation(() => mockWhitelistService as any);
      vi.mocked(SubscriptionRepository).mockImplementation(() => mockSubscriptionRepo as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue({
              id: mockSecuritizationId,
              status: 'OPEN',
              poolId: 'pool_123',
              tranches: [],
            }),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.createSubscription(mockUserId, validData)).rejects.toThrow(
        ValidationError
      );
    });

    it('should throw ValidationError if amount exceeds remaining capacity', async () => {
      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue({
              id: mockSecuritizationId,
              status: 'OPEN',
              poolId: 'pool_123',
              tranches: [
                {
                  id: mockTrancheId,
                  capital: new Decimal('10000'),
                  funded: new Decimal('9500'), // Only 500 remaining
                  isFullyFunded: false,
                },
              ],
            }),
          },
          subscription: {
            findFirst: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      const { WhitelistService } = await import('../whitelist.service.js');
      const mockWhitelistService = {
        isWhitelisted: vi.fn().mockResolvedValue(true),
      };
      vi.mocked(WhitelistService).mockImplementation(() => mockWhitelistService as any);

      const dataWithExcessiveAmount = { ...validData, amount: 1000 }; // Exceeds 500 remaining

      const testService = new SubscriptionService();
      await expect(
        testService.createSubscription(mockUserId, dataWithExcessiveAmount)
      ).rejects.toThrow(ValidationError);
    });

    it('should throw ConflictError if duplicate subscription exists', async () => {
      const { prisma } = await import('../../config/database.js');
      const { SubscriptionRepository } = await import('../../repositories/subscription.repository.js');
      const { WhitelistService } = await import('../whitelist.service.js');

      const mockSubscriptionRepo = {
        checkDuplicate: vi.fn().mockResolvedValue(true), // Duplicate exists
      };

      const mockWhitelistService = {
        isWhitelisted: vi.fn().mockResolvedValue(true),
      };

      vi.mocked(SubscriptionRepository).mockImplementation(() => mockSubscriptionRepo as any);
      vi.mocked(WhitelistService).mockImplementation(() => mockWhitelistService as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue({
              id: mockSecuritizationId,
              status: 'OPEN',
              poolId: 'pool_123',
              tranches: [
                {
                  id: mockTrancheId,
                  capital: new Decimal('10000'),
                  funded: new Decimal('5000'),
                  isFullyFunded: false,
                },
              ],
            }),
          },
          subscription: {
            create: vi.fn(),
            findFirst: vi.fn(),
          },
          payment: {
            create: vi.fn(),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.createSubscription(mockUserId, validData)).rejects.toThrow(
        ConflictError
      );
    });

    it('should validate minimum subscription amount', async () => {
      const { prisma } = await import('../../config/database.js');
      const { SubscriptionRepository } = await import('../../repositories/subscription.repository.js');
      const { WhitelistService } = await import('../whitelist.service.js');

      const mockSubscriptionRepo = {
        checkDuplicate: vi.fn().mockResolvedValue(false),
      };

      const mockWhitelistService = {
        isWhitelisted: vi.fn().mockResolvedValue(true),
      };

      vi.mocked(SubscriptionRepository).mockImplementation(() => mockSubscriptionRepo as any);
      vi.mocked(WhitelistService).mockImplementation(() => mockWhitelistService as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          securitization: {
            findUnique: vi.fn().mockResolvedValue({
              id: mockSecuritizationId,
              status: 'OPEN',
              poolId: 'pool_123',
              tranches: [
                {
                  id: mockTrancheId,
                  capital: new Decimal('10000'),
                  funded: new Decimal('5000'),
                  isFullyFunded: false,
                  minSubscription: new Decimal('1000'), // Minimum is 1000
                },
              ],
            }),
          },
          subscription: {
            create: vi.fn(),
            findFirst: vi.fn(),
          },
          payment: {
            create: vi.fn(),
          },
        };
        return callback(tx);
      });

      const dataWithLowAmount = { ...validData, amount: 500 }; // Below minimum

      const testService = new SubscriptionService();
      await expect(
        testService.createSubscription(mockUserId, dataWithLowAmount)
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('confirmPayment', () => {
    const mockPaymentId = 'pay_123';

    it('should confirm payment and update funding correctly', async () => {
      const mockPayment = {
        id: mockPaymentId,
        userId: mockUserId,
        amount: 1000,
        status: 'PENDING',
        subscription: {
          id: 'sub_123',
          securitizationId: mockSecuritizationId,
          tranche: {
            id: mockTrancheId,
            funded: new Decimal('5000'),
            capital: new Decimal('10000'),
          },
        },
      };

      const { prisma } = await import('../../config/database.js');
      const { SubscriptionRepository } = await import('../../repositories/subscription.repository.js');
      const { SecuritizationRepository } = await import('../../repositories/securitization.repository.js');

      const mockSubscriptionRepo = {
        findByIdWithRelations: vi.fn().mockResolvedValue({ id: 'sub_123' }),
      };

      const mockSecuritizationRepo = {
        updateFundingStatus: vi.fn().mockResolvedValue(undefined),
      };

      vi.mocked(SubscriptionRepository).mockImplementation(() => mockSubscriptionRepo as any);
      vi.mocked(SecuritizationRepository).mockImplementation(() => mockSecuritizationRepo as any);

      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          payment: {
            findUnique: vi.fn().mockResolvedValue(mockPayment),
            update: vi.fn().mockResolvedValue({ ...mockPayment, status: 'COMPLETED' }),
          },
          subscription: {
            update: vi.fn().mockResolvedValue({ id: 'sub_123' }),
          },
          tranche: {
            update: vi.fn()
              .mockResolvedValueOnce({ 
                id: mockTrancheId, 
                funded: new Decimal('6000'),
                capital: new Decimal('10000'),
              })
              .mockResolvedValueOnce({ id: mockTrancheId }),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      const result = await testService.confirmPayment(mockPaymentId, mockUserId);

      expect(result).toBeDefined();
    });

    it('should throw NotFoundError if payment does not exist', async () => {
      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          payment: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.confirmPayment(mockPaymentId, mockUserId)).rejects.toThrow(
        NotFoundError
      );
    });

    it('should throw ValidationError if user does not own payment', async () => {
      const mockPayment = {
        id: mockPaymentId,
        userId: 'other_user',
        amount: 1000,
        status: 'PENDING',
        subscription: { id: 'sub_123' },
      };

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          payment: {
            findUnique: vi.fn().mockResolvedValue(mockPayment),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.confirmPayment(mockPaymentId, mockUserId)).rejects.toThrow(
        ValidationError
      );
    });

    it('should throw ValidationError if payment is already confirmed', async () => {
      const mockPayment = {
        id: mockPaymentId,
        userId: mockUserId,
        amount: 1000,
        status: 'COMPLETED',
        subscription: { id: 'sub_123' },
      };

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
        const tx = {
          payment: {
            findUnique: vi.fn().mockResolvedValue(mockPayment),
          },
        };
        return callback(tx);
      });

      const testService = new SubscriptionService();
      await expect(testService.confirmPayment(mockPaymentId, mockUserId)).rejects.toThrow(
        ValidationError
      );
    });
  });
});
