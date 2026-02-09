import { Router } from 'express';
import { PoolService } from '../../services/pool.service.js';
import { createPoolDto, updatePoolDto, uploadLoansDto } from '../../dto/pool.dto.js';
import { validate } from '../middleware/validator.middleware.js';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const poolService = new PoolService();

router.post(
  '/',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  validate(createPoolDto),
  async (req: AuthRequest, res, next) => {
    try {
      const pool = await poolService.createPool(req.user!.id, req.body);
      res.status(201).json({ pool });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const pool = await poolService.getPoolById(req.params.id, req.user?.id, req.user?.role);
    res.json({ pool });
  } catch (error) {
    next(error);
  }
});

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const pools = await poolService.listPools({
      userId: req.user?.id,
      userRole: req.user?.role,
      status: req.query.status as string,
      marketplaceVisible: req.query.marketplace === 'true' ? true : undefined,
      skip: req.query.skip ? Number(req.query.skip) : undefined,
      take: req.query.take ? Number(req.query.take) : undefined,
    });
    res.json({ pools });
  } catch (error) {
    next(error);
  }
});

router.put(
  '/:id',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  validate(updatePoolDto),
  async (req: AuthRequest, res, next) => {
    try {
      const pool = await poolService.updatePool(req.params.id, req.user!.id, req.body, req.user?.role);
      res.json({ pool });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/loans/upload',
  authenticate,
  requireRole('POOL_MANAGER', 'ORIGINATOR', 'PLATFORM_ADMIN'),
  validate(uploadLoansDto),
  async (req: AuthRequest, res, next) => {
    try {
      const loans = await poolService.uploadLoans(req.params.id, req.user!.id, req.body, req.user?.role);
      res.status(201).json({ loans, count: loans.length });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
