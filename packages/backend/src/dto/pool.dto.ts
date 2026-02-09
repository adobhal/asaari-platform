import { z } from 'zod';

export const createPoolDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  originatorAddress: z.string().optional(),
  collateralType: z.enum(['BTC', 'ETH', 'other']).optional(),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.any()).optional(),
});

export const updatePoolDto = createPoolDto.partial();

export const uploadLoansDto = z.object({
  loans: z.array(
    z.object({
      principal: z.number().positive(),
      rateBps: z.number().int().min(0).max(100000), // 0-1000% in basis points
      collateralSats: z.number().int().optional(),
      ltvBps: z.number().int().min(0).max(10000).optional(), // 0-100% in basis points
      status: z.string().default('current'),
    })
  ),
});

export type CreatePoolDto = z.infer<typeof createPoolDto>;
export type UpdatePoolDto = z.infer<typeof updatePoolDto>;
export type UploadLoansDto = z.infer<typeof uploadLoansDto>;
