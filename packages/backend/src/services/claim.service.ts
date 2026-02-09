import { ClaimRepository } from '../repositories/claim.repository.js';
import { EpochDistributionRepository } from '../repositories/epoch-distribution.repository.js';
import { SubscriptionRepository } from '../repositories/subscription.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export class ClaimService {
  private claimRepository: ClaimRepository;
  private epochDistributionRepository: EpochDistributionRepository;
  private subscriptionRepository: SubscriptionRepository;

  constructor() {
    this.claimRepository = new ClaimRepository();
    this.epochDistributionRepository = new EpochDistributionRepository();
    this.subscriptionRepository = new SubscriptionRepository();
  }

  async claimDistribution(
    securitizationId: string,
    epochId: number,
    trancheId: string,
    address: string,
    userId?: string
  ) {
    // Get epoch distribution
    const epochDistribution = await this.epochDistributionRepository.findByEpoch(
      securitizationId,
      epochId
    );

    if (!epochDistribution) {
      throw new NotFoundError('Epoch distribution');
    }

    // Get claim record
    const claim = await this.claimRepository.findClaim(
      epochDistribution.id,
      trancheId,
      address
    );

    if (!claim) {
      throw new NotFoundError('Claim record');
    }

    const claimableAmount = Number(claim.claimableAmount);
    const alreadyClaimed = Number(claim.claimedAmount || 0);
    const remainingClaimable = claimableAmount - alreadyClaimed;

    if (remainingClaimable <= 0) {
      throw new ValidationError('No remaining claimable amount');
    }

    // Record the claim
    await this.claimRepository.recordClaim(
      epochDistribution.id,
      trancheId,
      address,
      remainingClaimable,
      userId
    );

    return {
      claimableAmount: remainingClaimable,
      totalClaimable: claimableAmount,
      previouslyClaimed: alreadyClaimed,
    };
  }

  async getClaimableAmount(
    securitizationId: string,
    epochId: number,
    trancheId: string,
    address: string
  ) {
    const epochDistribution = await this.epochDistributionRepository.findByEpoch(
      securitizationId,
      epochId
    );

    if (!epochDistribution) {
      throw new NotFoundError('Epoch distribution');
    }

    const claim = await this.claimRepository.findClaim(
      epochDistribution.id,
      trancheId,
      address
    );

    if (!claim) {
      return {
        claimableAmount: 0,
        claimedAmount: 0,
        remainingClaimable: 0,
      };
    }

    const claimableAmount = Number(claim.claimableAmount);
    const claimedAmount = Number(claim.claimedAmount || 0);
    const remainingClaimable = claimableAmount - claimedAmount;

    return {
      claimableAmount,
      claimedAmount,
      remainingClaimable,
    };
  }

  async getUserClaims(userId: string) {
    return this.claimRepository.findByUser(userId);
  }

  async getAddressClaims(address: string) {
    return this.claimRepository.findByAddress(address);
  }
}
