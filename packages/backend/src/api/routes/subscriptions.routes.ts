import { Router } from 'express';
import { SubscriptionService } from '../../services/subscription.service.js';
import { createSubscriptionDto, confirmPaymentDto } from '../../dto/subscription.dto.js';
import { validate } from '../middleware/validator.middleware.js';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';

const router = Router();
const subscriptionService = new SubscriptionService();

router.post(
  '/',
  authenticate,
  validate(createSubscriptionDto),
  async (req: AuthRequest, res, next) => {
    try {
      const subscription = await subscriptionService.createSubscription(
        req.user!.id,
        req.body
      );
      res.status(201).json({ subscription });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const subscription = await subscriptionService.getSubscriptionById(
      req.params.id,
      req.user?.id,
      req.user?.role
    );
    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const subscriptions = await subscriptionService.listSubscriptions({
      userId: req.user?.id,
      userRole: req.user?.role,
      securitizationId: req.query.securitizationId as string,
      trancheId: req.query.trancheId as string,
      status: req.query.status as string,
      skip: req.query.skip ? Number(req.query.skip) : undefined,
      take: req.query.take ? Number(req.query.take) : undefined,
    });
    res.json({ subscriptions });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/payments/confirm',
  authenticate,
  validate(confirmPaymentDto),
  async (req: AuthRequest, res, next) => {
    try {
      const subscription = await subscriptionService.confirmPayment(
        req.body.paymentId,
        req.user!.id
      );
      res.json({ subscription });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
