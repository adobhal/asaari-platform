import { z } from 'zod';

// Ethereum address validation (0x followed by 40 hex characters)
const ethereumAddressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address format');

// Email address validation for off-chain subscriptions
const emailAddressSchema = z.string().email('Invalid email address format');

// Address can be either Ethereum address or email
const addressSchema = z.union([ethereumAddressSchema, emailAddressSchema], {
  errorMap: () => ({ message: 'Address must be a valid Ethereum address (0x...) or email address' }),
});

export const createSubscriptionDto = z.object({
  securitizationId: z.string().uuid(),
  trancheId: z.string().uuid(),
  address: addressSchema,
  amount: z.number().positive(),
  paymentMethod: z.enum(['WIRE', 'ACH', 'CRYPTO', 'CHECK']),
  paymentDetails: z.record(z.any()).optional(),
});

export const confirmPaymentDto = z.object({
  paymentId: z.string().uuid(),
});

export type CreateSubscriptionDto = z.infer<typeof createSubscriptionDto>;
export type ConfirmPaymentDto = z.infer<typeof confirmPaymentDto>;
