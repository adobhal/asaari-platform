import { Router } from 'express';
import { WhitelistService } from '../../services/whitelist.service.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const whitelistService = new WhitelistService();

// Add address to whitelist
router.post(
  '/pools/:poolId/whitelist',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const { address } = req.body;
      if (!address) {
        return res.status(400).json({ error: 'Address is required' });
      }
      const whitelist = await whitelistService.addToWhitelist(
        req.params.poolId,
        address,
        req.user?.id
      );
      res.json({ whitelist });
    } catch (error) {
      next(error);
    }
  }
);

// Remove address from whitelist
router.delete(
  '/pools/:poolId/whitelist/:address',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      await whitelistService.removeFromWhitelist(
        req.params.poolId,
        req.params.address,
        req.user?.id
      );
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

// Get whitelist for pool
router.get('/pools/:poolId/whitelist', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const whitelist = await whitelistService.getWhitelist(req.params.poolId);
    res.json({ whitelist });
  } catch (error) {
    next(error);
  }
});

export default router;
