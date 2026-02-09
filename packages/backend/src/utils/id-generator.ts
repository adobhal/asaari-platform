import { randomBytes } from 'crypto';

/**
 * Generate a unique ID for entities
 * Format: prefix_timestamp_random
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36);
  const random = randomBytes(4).toString('hex');
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Generate IDs for different entity types
 */
export const generatePoolId = () => generateId('pool');
export const generateSecuritizationId = () => generateId('sec');
export const generateTrancheId = () => generateId('tranche');
export const generateSubscriptionId = () => generateId('sub');
export const generateUserId = () => generateId('user');
export const generatePaymentId = () => generateId('pay');
