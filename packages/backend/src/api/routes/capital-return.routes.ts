import { Router } from 'express';
import { CapitalReturnService } from '../../services/capital-return.service.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const capitalReturnService = new CapitalReturnService();

// Calculate capital return
router.post(
  '/securitizations/:securitizationId/capital-return',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const capitalReturn = await capitalReturnService.calculateCapitalReturn(
        req.params.securitizationId
      );
      res.json({ capitalReturn });
    } catch (error) {
      next(error);
    }
  }
);

// Get capital return
router.get(
  '/securitizations/:securitizationId/capital-return',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const capitalReturn = await capitalReturnService.getCapitalReturn(req.params.securitizationId);
      res.json({ capitalReturn });
    } catch (error) {
      next(error);
    }
  }
);

// Claim capital return
router.post(
  '/securitizations/:securitizationId/capital-return/claim',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const { trancheId, address } = req.body;
      if (!trancheId || !address) {
        return res.status(400).json({ error: 'trancheId and address are required' });
      }

      const result = await capitalReturnService.claimCapitalReturn(
        req.params.securitizationId,
        trancheId,
        address,
        req.user?.id
      );
      res.json({ claim: result });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
