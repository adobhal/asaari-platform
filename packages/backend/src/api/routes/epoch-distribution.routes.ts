import { Router } from 'express';
import { EpochDistributionService } from '../../services/epoch-distribution.service.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const epochDistributionService = new EpochDistributionService();

// Distribute epoch
router.post(
  '/securitizations/:securitizationId/distribute',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const { epochId } = req.body;
      const distribution = await epochDistributionService.distributeEpoch(
        req.params.securitizationId,
        epochId
      );
      res.json({ distribution });
    } catch (error) {
      next(error);
    }
  }
);

// Get epoch distribution
router.get(
  '/securitizations/:securitizationId/epoch/:epochId',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const epochId = parseInt(req.params.epochId);
      if (isNaN(epochId)) {
        return res.status(400).json({ error: 'Invalid epoch ID' });
      }
      const distribution = await epochDistributionService.getEpoch(
        req.params.securitizationId,
        epochId
      );
      res.json({ distribution });
    } catch (error) {
      next(error);
    }
  }
);

// Get all epochs for securitization
router.get(
  '/securitizations/:securitizationId/epochs',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const epochs = await epochDistributionService.getEpochs(req.params.securitizationId);
      res.json({ epochs });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
