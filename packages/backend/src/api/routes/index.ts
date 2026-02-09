import { Router } from 'express';
import authRoutes from './auth.routes.js';
import poolRoutes from './pools.routes.js';
import securitizationRoutes from './securitizations.routes.js';
import subscriptionRoutes from './subscriptions.routes.js';
import whitelistRoutes from './whitelist.routes.js';
import remittanceRoutes from './remittance.routes.js';
import epochDistributionRoutes from './epoch-distribution.routes.js';
import claimsRoutes from './claims.routes.js';
import capitalReturnRoutes from './capital-return.routes.js';
import loanGenerationRoutes from './loan-generation.routes.js';
import healthRoutes from './health.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/pools', poolRoutes);
router.use('/securitizations', securitizationRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/', whitelistRoutes);
router.use('/', remittanceRoutes);
router.use('/', epochDistributionRoutes);
router.use('/', claimsRoutes);
router.use('/', capitalReturnRoutes);
router.use('/', loanGenerationRoutes);
router.use('/health', healthRoutes);

export default router;
