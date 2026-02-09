import { describe, it, expect } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import {
  toNumber,
  addDecimals,
  subtractDecimals,
  multiplyDecimals,
  divideDecimals,
  compareDecimals,
  greaterThan,
  lessThan,
  equals,
  toDecimal,
} from '../decimal.js';

describe('Decimal Utilities', () => {
  describe('toNumber', () => {
    it('should convert Decimal to number', () => {
      const decimal = new Decimal('123.45');
      expect(toNumber(decimal)).toBe(123.45);
    });

    it('should convert string to number', () => {
      expect(toNumber('123.45')).toBe(123.45);
    });

    it('should return number as-is', () => {
      expect(toNumber(123.45)).toBe(123.45);
    });

    it('should return 0 for null', () => {
      expect(toNumber(null)).toBe(0);
    });

    it('should return 0 for undefined', () => {
      expect(toNumber(undefined)).toBe(0);
    });
  });

  describe('addDecimals', () => {
    it('should add two Decimal values', () => {
      const result = addDecimals(new Decimal('100'), new Decimal('50'));
      expect(result.toNumber()).toBe(150);
    });

    it('should add Decimal and number', () => {
      const result = addDecimals(new Decimal('100'), 50);
      expect(result.toNumber()).toBe(150);
    });

    it('should add two numbers', () => {
      const result = addDecimals(100, 50);
      expect(result.toNumber()).toBe(150);
    });
  });

  describe('subtractDecimals', () => {
    it('should subtract two Decimal values', () => {
      const result = subtractDecimals(new Decimal('100'), new Decimal('50'));
      expect(result.toNumber()).toBe(50);
    });
  });

  describe('multiplyDecimals', () => {
    it('should multiply two Decimal values', () => {
      const result = multiplyDecimals(new Decimal('100'), new Decimal('1.5'));
      expect(result.toNumber()).toBe(150);
    });
  });

  describe('divideDecimals', () => {
    it('should divide two Decimal values', () => {
      const result = divideDecimals(new Decimal('100'), new Decimal('2'));
      expect(result.toNumber()).toBe(50);
    });
  });

  describe('compareDecimals', () => {
    it('should return -1 when a < b', () => {
      expect(compareDecimals(10, 20)).toBe(-1);
    });

    it('should return 0 when a === b', () => {
      expect(compareDecimals(10, 10)).toBe(0);
    });

    it('should return 1 when a > b', () => {
      expect(compareDecimals(20, 10)).toBe(1);
    });
  });

  describe('comparison helpers', () => {
    it('greaterThan should work correctly', () => {
      expect(greaterThan(20, 10)).toBe(true);
      expect(greaterThan(10, 20)).toBe(false);
      expect(greaterThan(10, 10)).toBe(false);
    });

    it('lessThan should work correctly', () => {
      expect(lessThan(10, 20)).toBe(true);
      expect(lessThan(20, 10)).toBe(false);
      expect(lessThan(10, 10)).toBe(false);
    });

    it('equals should work correctly', () => {
      expect(equals(10, 10)).toBe(true);
      expect(equals(10, 20)).toBe(false);
    });
  });

  describe('toDecimal', () => {
    it('should return Decimal as-is', () => {
      const decimal = new Decimal('123.45');
      expect(toDecimal(decimal)).toBe(decimal);
    });

    it('should convert number to Decimal', () => {
      const result = toDecimal(123.45);
      expect(result.toNumber()).toBe(123.45);
    });

    it('should convert string to Decimal', () => {
      const result = toDecimal('123.45');
      expect(result.toNumber()).toBe(123.45);
    });
  });
});
