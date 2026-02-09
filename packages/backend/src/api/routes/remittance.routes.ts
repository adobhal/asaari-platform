import { Router } from 'express';
import { RemittanceService } from '../../services/remittance.service.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const remittanceService = new RemittanceService();

// Record remittance
router.post(
  '/securitizations/:securitizationId/remittance',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const { amount, period, notes } = req.body;
      if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Valid amount is required' });
      }

      const remittance = await remittanceService.recordRemittance(
        req.params.securitizationId,
        amount,
        period,
        req.user?.id,
        notes
      );
      res.json({ remittance });
    } catch (error) {
      next(error);
    }
  }
);

// Get remittances for securitization
router.get(
  '/securitizations/:securitizationId/remittance',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const remittances = await remittanceService.getRemittances(req.params.securitizationId);
      let total = 0;
      try {
        total = await remittanceService.getTotalRemittance(req.params.securitizationId);
      } catch (err) {
        // If total calculation fails, default to 0
        total = 0;
      }
      res.json({ remittances: remittances || [], total });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
