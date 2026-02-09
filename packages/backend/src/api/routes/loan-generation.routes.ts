import { Router } from 'express';
import { LoanGenerationService } from '../../services/loan-generation.service.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const loanGenerationService = new LoanGenerationService();

// Generate loan book
router.post(
  '/pools/:poolId/loans/generate',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const { numLoans, totalPrincipal, seed, btcPriceUsd } = req.body;

      const result = await loanGenerationService.generateLoans(req.params.poolId, {
        numLoans,
        totalPrincipal,
        seed,
        btcPriceUsd,
      });

      // Link loans to pool
      const linked = await loanGenerationService.linkLoansToPool(req.params.poolId, result.loans);

      res.json({
        linked,
        totalPrincipal: result.totalPrincipal,
        seed: result.seed,
        numLoans: result.loans.length,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
