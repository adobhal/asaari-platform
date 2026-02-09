import { RemittanceRepository } from '../repositories/remittance.repository.js';
import { PoolRepository } from '../repositories/pool.repository.js';
import { SecuritizationRepository } from '../repositories/securitization.repository.js';
import { ValidationError, NotFoundError } from '../utils/errors.js';

export class RemittanceService {
  private remittanceRepository: RemittanceRepository;
  private poolRepository: PoolRepository;
  private securitizationRepository: SecuritizationRepository;

  constructor() {
    this.remittanceRepository = new RemittanceRepository();
    this.poolRepository = new PoolRepository();
    this.securitizationRepository = new SecuritizationRepository();
  }

  async recordRemittance(
    securitizationId: string,
    amount: number,
    period?: string,
    userId?: string,
    notes?: string
  ) {
    if (amount <= 0) {
      throw new ValidationError('Remittance amount must be positive');
    }

    const securitization = await this.securitizationRepository.findById(securitizationId);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    const poolId = securitization.poolId;
    const pool = await this.poolRepository.findById(poolId);
    if (!pool) {
      throw new NotFoundError('Pool');
    }

    // Generate period if not provided (YYYY-MM format)
    if (!period) {
      const now = new Date();
      period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    return this.remittanceRepository.create({
      poolId,
      securitizationId,
      amount,
      period,
      recordedBy: userId,
      notes,
    });
  }

  async getRemittances(securitizationId: string) {
    const securitization = await this.securitizationRepository.findById(securitizationId);
    if (!securitization) {
      throw new NotFoundError('Securitization');
    }

    try {
      return await this.remittanceRepository.findBySecuritizationId(securitizationId);
    } catch (error: unknown) {
      // If model doesn't exist or table doesn't exist, return empty array
      if (error instanceof Error && (error.message?.includes('findMany') || error.message?.includes('undefined'))) {
        return [];
      }
      throw error;
    }
  }

  async getTotalRemittance(securitizationId: string): Promise<number> {
    try {
      return await this.remittanceRepository.getTotalRemittance(securitizationId);
    } catch (error: unknown) {
      // If model doesn't exist or table doesn't exist, return 0
      if (error instanceof Error && (error.message?.includes('aggregate') || error.message?.includes('undefined'))) {
        return 0;
      }
      throw error;
    }
  }
}
