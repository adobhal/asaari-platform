import { Decimal } from '@prisma/client/runtime/library';
import { Prisma } from '@prisma/client';

/**
 * Convert Prisma Decimal, string, or number to JavaScript number
 * Use with caution for large values - prefer Decimal operations when possible
 */
export function toNumber(value: Prisma.Decimal | string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }
  if (value instanceof Decimal) {
    return value.toNumber();
  }
  return Number(value);
}

/**
 * Add two Decimal values safely
 */
export function addDecimals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.plus(decB);
}

/**
 * Subtract two Decimal values safely
 */
export function subtractDecimals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.minus(decB);
}

/**
 * Multiply two Decimal values safely
 */
export function multiplyDecimals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.mul(decB);
}

/**
 * Divide two Decimal values safely
 */
export function divideDecimals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): Decimal {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.div(decB);
}

/**
 * Compare two Decimal values
 * Returns: -1 if a < b, 0 if a === b, 1 if a > b
 */
export function compareDecimals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): number {
  const decA = a instanceof Decimal ? a : new Decimal(a);
  const decB = b instanceof Decimal ? b : new Decimal(b);
  return decA.comparedTo(decB);
}

/**
 * Check if a >= b
 */
export function greaterThanOrEqual(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): boolean {
  return compareDecimals(a, b) >= 0;
}

/**
 * Check if a > b
 */
export function greaterThan(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): boolean {
  return compareDecimals(a, b) > 0;
}

/**
 * Check if a <= b
 */
export function lessThanOrEqual(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): boolean {
  return compareDecimals(a, b) <= 0;
}

/**
 * Check if a < b
 */
export function lessThan(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): boolean {
  return compareDecimals(a, b) < 0;
}

/**
 * Check if a === b
 */
export function equals(
  a: Prisma.Decimal | string | number,
  b: Prisma.Decimal | string | number
): boolean {
  return compareDecimals(a, b) === 0;
}

/**
 * Create a Decimal from a value
 */
export function toDecimal(value: Prisma.Decimal | string | number): Decimal {
  if (value instanceof Decimal) {
    return value;
  }
  return new Decimal(value);
}
