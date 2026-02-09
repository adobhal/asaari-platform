import { WhitelistRepository } from '../repositories/whitelist.repository.js';
import { PoolRepository } from '../repositories/pool.repository.js';
import { ValidationError, NotFoundError, AuthorizationError } from '../utils/errors.js';

export class WhitelistService {
  private whitelistRepository: WhitelistRepository;
  private poolRepository: PoolRepository;

  constructor() {
    this.whitelistRepository = new WhitelistRepository();
    this.poolRepository = new PoolRepository();
  }

  async addToWhitelist(poolId: string, address: string, userId?: string) {
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Verify user owns the pool
    if (userId && pool.originatorId !== userId) {
      throw new AuthorizationError('You can only modify whitelists for your own pools');
    }

    return this.whitelistRepository.addToWhitelist(poolId, address, userId);
  }

  async removeFromWhitelist(poolId: string, address: string, userId?: string) {
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Verify user owns the pool
    if (userId && pool.originatorId !== userId) {
      throw new AuthorizationError('You can only modify whitelists for your own pools');
    }

    return this.whitelistRepository.removeFromWhitelist(poolId, address);
  }

  async getWhitelist(poolId: string) {
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    return this.whitelistRepository.findByPoolId(poolId);
  }

  async isWhitelisted(poolId: string, address: string): Promise<boolean> {
    return this.whitelistRepository.isWhitelisted(poolId, address);
  }
}
