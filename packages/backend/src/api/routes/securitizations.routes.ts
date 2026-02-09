import { Router } from 'express';
import { SecuritizationService } from '../../services/securitization.service.js';
import { createSecuritizationDto, updateSecuritizationDto } from '../../dto/securitization.dto.js';
import { validate } from '../middleware/validator.middleware.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const securitizationService = new SecuritizationService();

router.post(
  '/',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  validate(createSecuritizationDto),
  async (req: AuthRequest, res, next) => {
    try {
      const securitization = await securitizationService.createSecuritization(
        req.user!.id,
        req.body
      );
      res.status(201).json({ securitization });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const securitization = await securitizationService.getSecuritizationById(
      req.params.id,
      req.user?.id,
      req.user?.role
    );
    res.json({ securitization });
  } catch (error) {
    next(error);
  }
});

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const securitizations = await securitizationService.listSecuritizations({
      userId: req.user?.id,
      userRole: req.user?.role,
      poolId: req.query.poolId as string,
      status: req.query.status as string,
      marketplaceVisible: req.query.marketplace === 'true' ? true : undefined,
      skip: req.query.skip ? Number(req.query.skip) : undefined,
      take: req.query.take ? Number(req.query.take) : undefined,
    });
    res.json({ securitizations });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/:id/marketplace/connect',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  async (req: AuthRequest, res, next) => {
    try {
      const securitization = await securitizationService.connectToMarketplace(
        req.params.id,
        req.user!.id,
        req.user?.role
      );
      res.json({ securitization });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
