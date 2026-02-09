import { z } from 'zod';

export const registerDto = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['PLATFORM_ADMIN', 'POOL_MANAGER', 'ORIGINATOR', 'FUND_MANAGER', 'INVESTOR']).default('INVESTOR'),
});

export const loginDto = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterDto = z.infer<typeof registerDto>;
export type LoginDto = z.infer<typeof loginDto>;
