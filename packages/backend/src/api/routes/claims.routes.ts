import { Router } from 'express';
import { ClaimService } from '../../services/claim.service.js';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const claimService = new ClaimService();

// Claim distribution
router.post(
  '/securitizations/:securitizationId/claim',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const { epochId, trancheId, address } = req.body;
      if (!epochId || !trancheId || !address) {
        return res.status(400).json({ error: 'epochId, trancheId, and address are required' });
      }

      const result = await claimService.claimDistribution(
        req.params.securitizationId,
        epochId,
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

// Get claimable amount
router.get(
  '/securitizations/:securitizationId/claimable',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
      const { epochId, trancheId, address } = req.query;
      if (!epochId || !trancheId || !address) {
        return res.status(400).json({ error: 'epochId, trancheId, and address are required' });
      }

      const result = await claimService.getClaimableAmount(
        req.params.securitizationId,
        parseInt(epochId as string),
        trancheId as string,
        address as string
      );
      res.json({ claimable: result });
    } catch (error) {
      next(error);
    }
  }
);

// Get user's claims
router.get('/claims', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const claims = await claimService.getUserClaims(req.user!.id);
    res.json({ claims });
  } catch (error) {
    next(error);
  }
});

export default router;
