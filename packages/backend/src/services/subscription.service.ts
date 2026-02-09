import { SubscriptionStatus, PaymentMethod } from '@prisma/client';
import { SubscriptionRepository } from '../repositories/subscription.repository.js';
import { SecuritizationRepository } from '../repositories/securitization.repository.js';
import { WhitelistService } from './whitelist.service.js';
import { generateSubscriptionId, generatePaymentId } from '../utils/id-generator.js';
import { NotFoundError, ValidationError, ConflictError } from '../utils/errors.js';
import { CreateSubscriptionDto } from '../dto/subscription.dto.js';
import { withTransaction } from '../utils/transaction.js';
import {
  toNumber,
  toDecimal,
  subtractDecimals,
  greaterThan,
  lessThan,
  greaterThanOrEqual,
} from '../utils/decimal.js';

export class SubscriptionService {
  private subscriptionRepository: SubscriptionRepository;
  private securitizationRepository: SecuritizationRepository;
  private whitelistService: WhitelistService;

  constructor() {
    this.subscriptionRepository = new SubscriptionRepository();
    this.securitizationRepository = new SecuritizationRepository();
    this.whitelistService = new WhitelistService();
  }

  async createSubscription(userId: string, data: CreateSubscriptionDto) {
    return withTransaction(async (tx) => {
      // Validate securitization exists and is open
      const securitization = await tx.securitization.findUnique({
        where: { id: data.securitizationId },
        include: { tranches: true, pool: true },
      });

      if (!securitization) {
        throw new NotFoundError('Securitization');
      }

      if (securitization.status !== 'OPEN') {
        throw new ValidationError('Securitization is not open for subscriptions');
      }

      // Check whitelist (if pool has whitelist enabled)
      const isWhitelisted = await this.whitelistService.isWhitelisted(
        securitization.poolId,
        data.address
      );
      if (!isWhitelisted) {
        throw new ValidationError('Address is not whitelisted for this pool');
      }

      // Find tranche
      const tranche = securitization.tranches.find((t) => t.id === data.trancheId);
      if (!tranche) {
        throw new NotFoundError('Tranche');
      }

      if (tranche.isFullyFunded) {
        throw new ValidationError('Tranche is fully funded');
      }

      // Check for duplicate subscription
      const isDuplicate = await this.subscriptionRepository.checkDuplicate(
        data.securitizationId,
        data.trancheId,
        data.address
      );
      if (isDuplicate) {
        throw new ConflictError('Subscription already exists for this address');
      }

      // Validate amount using Decimal for precision
      const currentFunded = tranche.funded;
      const capital = tranche.capital;
      const remaining = subtractDecimals(capital, currentFunded);
      const amountDecimal = toDecimal(data.amount);

      if (greaterThan(amountDecimal, remaining)) {
        throw new ValidationError(
          `Amount exceeds remaining capacity. Remaining: ${toNumber(remaining)}`
        );
      }

      if (tranche.minSubscription) {
        const minSubscription = tranche.minSubscription;
        if (lessThan(amountDecimal, minSubscription)) {
          throw new ValidationError(
            `Amount below minimum subscription: ${toNumber(minSubscription)}`
          );
        }
      }

      if (tranche.maxSubscription) {
        const maxSubscription = tranche.maxSubscription;
        if (greaterThan(amountDecimal, maxSubscription)) {
          throw new ValidationError(
            `Amount exceeds maximum subscription: ${toNumber(maxSubscription)}`
          );
        }
      }

      // Create subscription
      const subscription = await tx.subscription.create({
        data: {
          id: generateSubscriptionId(),
          securitizationId: data.securitizationId,
          trancheId: data.trancheId,
          userId,
          address: data.address,
          amount: data.amount,
          status: 'PENDING',
          subscriptionType: 'offchain',
        },
      });

      // Create payment record
      await tx.payment.create({
        data: {
          id: generatePaymentId(),
          subscriptionId: subscription.id,
          userId,
          amount: data.amount,
          currency: 'USDC',
          method: data.paymentMethod,
          status: 'PENDING',
          paymentDetails: data.paymentDetails || {},
        },
      });

      return this.subscriptionRepository.findByIdWithRelations(subscription.id);
    });
  }

  async confirmPayment(paymentId: string, userId: string) {
    return withTransaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
          subscription: {
            include: {
              tranche: true,
            },
          },
        },
      });

      if (!payment) {
        throw new NotFoundError('Payment');
      }

      // Check authorization (user owns payment or is admin)
      if (payment.userId !== userId) {
        throw new ValidationError('You can only confirm your own payments');
      }

      if (payment.status !== 'PENDING') {
        throw new ValidationError(`Payment is already ${payment.status}`);
      }

      // Update payment status
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'COMPLETED',
          confirmedAt: new Date(),
        },
      });

      // Update subscription status
      await tx.subscription.update({
        where: { id: payment.subscriptionId },
        data: {
          status: 'CONFIRMED',
          tokenBalance: payment.amount,
        },
      });

      // Update tranche funding using atomic increment to prevent race conditions
      const tranche = payment.subscription.tranche;
      
      // Use atomic increment operation to prevent race conditions
      const updatedTranche = await tx.tranche.update({
        where: { id: tranche.id },
        data: {
          funded: { increment: payment.amount },
        },
      });

      // Check if fully funded after atomic update
      const isFullyFunded = greaterThanOrEqual(updatedTranche.funded, updatedTranche.capital);

      if (isFullyFunded) {
        await tx.tranche.update({
          where: { id: tranche.id },
          data: { isFullyFunded: true },
        });
      }

      // Update securitization funding status
      await this.securitizationRepository.updateFundingStatus(
        payment.subscription.securitizationId
      );

      return this.subscriptionRepository.findByIdWithRelations(payment.subscriptionId);
    });
  }

  async getSubscriptionById(id: string, userId?: string, userRole?: string) {
    const subscription = await this.subscriptionRepository.findByIdWithRelations(id);
    if (!subscription) {
      throw new NotFoundError('Subscription');
    }

    // PLATFORM_ADMIN can see all subscriptions
    if (userRole !== 'PLATFORM_ADMIN') {
      // Check access
      if (userId && subscription.userId !== userId) {
        throw new NotFoundError('Subscription');
      }
    }

    return subscription;
  }

  async listSubscriptions(params: {
    userId?: string;
    userRole?: string;
    securitizationId?: string;
    trancheId?: string;
    status?: string;
    skip?: number;
    take?: number;
  }) {
    // PLATFORM_ADMIN can see all subscriptions
    const filterUserId = params.userRole === 'PLATFORM_ADMIN' ? undefined : params.userId;
    
    return this.subscriptionRepository.findManyWithFilters({
      userId: filterUserId,
      securitizationId: params.securitizationId,
      trancheId: params.trancheId,
      status: params.status,
      skip: params.skip,
      take: params.take || 20,
    });
  }
}
