import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import type { Prisma } from '@prisma/client';

/**
 * Execute a function within a database transaction
 * Provides retry logic for transient failures
 */
export async function withTransaction<T>(
  callback: (tx: Omit<Prisma.TransactionClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<T>,
  maxRetries = 3
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await prisma.$transaction(callback, {
        maxWait: 5000,
        timeout: 10000,
      });
    } catch (error) {
      lastError = error as Error;
      
      // Check if it's a retryable error (deadlock, serialization failure)
      const isRetryable = 
        error instanceof Error &&
        (error.message.includes('deadlock') ||
         error.message.includes('serialization') ||
         error.message.includes('could not serialize'));

      // If not retryable, throw immediately
      if (!isRetryable) {
        throw error;
      }

      // If this is the last attempt, throw the error
      if (attempt === maxRetries) {
        throw error;
      }

      logger.warn(`Transaction retry attempt ${attempt}/${maxRetries}`, {
        error: error instanceof Error ? error.message : String(error),
      });

      // Exponential backoff
      await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 100));
    }
  }

  throw lastError || new Error('Transaction failed after retries');
}
