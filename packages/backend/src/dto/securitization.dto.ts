import { z } from 'zod';

export const createSecuritizationDto = z
  .object({
    poolId: z.string().uuid(),
    name: z.string().min(1).max(255),
    description: z.string().optional(),
    seniorCapital: z.number().positive(),
    mezzanineCapital: z.number().positive(),
    juniorCapital: z.number().positive(),
    seniorCouponBps: z.number().int().min(0).max(100000),
    mezzanineCouponBps: z.number().int().min(0).max(100000),
    reserveTopupPct: z.number().min(0).max(1),
    reserveCapPct: z.number().min(0).max(1),
    minSubscription: z.number().positive().optional(),
    maxSubscription: z.number().positive().optional(),
    openDate: z.string().datetime().optional(),
    closeDate: z.string().datetime().optional(),
    maturityDate: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      // Validate closeDate is after openDate if both are provided
      if (data.openDate && data.closeDate) {
        return new Date(data.openDate) < new Date(data.closeDate);
      }
      return true;
    },
    {
      message: 'closeDate must be after openDate',
      path: ['closeDate'],
    }
  )
  .refine(
    (data) => {
      // Validate maturityDate is after closeDate if both are provided
      if (data.closeDate && data.maturityDate) {
        return new Date(data.closeDate) < new Date(data.maturityDate);
      }
      return true;
    },
    {
      message: 'maturityDate must be after closeDate',
      path: ['maturityDate'],
    }
  )
  .refine(
    (data) => {
      // Validate maturityDate is after openDate if both are provided (and closeDate is not)
      if (data.openDate && data.maturityDate && !data.closeDate) {
        return new Date(data.openDate) < new Date(data.maturityDate);
      }
      return true;
    },
    {
      message: 'maturityDate must be after openDate',
      path: ['maturityDate'],
    }
  );

export const updateSecuritizationDto = z
  .object({
    poolId: z.string().uuid().optional(),
    name: z.string().min(1).max(255).optional(),
    description: z.string().optional(),
    seniorCapital: z.number().positive().optional(),
    mezzanineCapital: z.number().positive().optional(),
    juniorCapital: z.number().positive().optional(),
    seniorCouponBps: z.number().int().min(0).max(100000).optional(),
    mezzanineCouponBps: z.number().int().min(0).max(100000).optional(),
    reserveTopupPct: z.number().min(0).max(1).optional(),
    reserveCapPct: z.number().min(0).max(1).optional(),
    minSubscription: z.number().positive().optional(),
    maxSubscription: z.number().positive().optional(),
    openDate: z.string().datetime().optional(),
    closeDate: z.string().datetime().optional(),
    maturityDate: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.openDate && data.closeDate) {
        return new Date(data.openDate) < new Date(data.closeDate);
      }
      return true;
    },
    {
      message: 'closeDate must be after openDate',
      path: ['closeDate'],
    }
  )
  .refine(
    (data) => {
      if (data.closeDate && data.maturityDate) {
        return new Date(data.closeDate) < new Date(data.maturityDate);
      }
      return true;
    },
    {
      message: 'maturityDate must be after closeDate',
      path: ['maturityDate'],
    }
  )
  .refine(
    (data) => {
      if (data.openDate && data.maturityDate && !data.closeDate) {
        return new Date(data.openDate) < new Date(data.maturityDate);
      }
      return true;
    },
    {
      message: 'maturityDate must be after openDate',
      path: ['maturityDate'],
    }
  );

export type CreateSecuritizationDto = z.infer<typeof createSecuritizationDto>;
export type UpdateSecuritizationDto = z.infer<typeof updateSecuritizationDto>;
