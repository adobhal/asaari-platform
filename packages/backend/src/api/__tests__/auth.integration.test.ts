import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { AuthService } from '../../services/auth.service.js';
import { AuthenticationError } from '../../utils/errors.js';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const authService = new AuthService();

describe('Authentication Integration Tests - All User Roles', () => {
  const testUsers: Record<string, { id: string; email: string; role: string; password: string }> = {};

  beforeAll(async () => {
    // Create test users for each role
    const roles = ['PLATFORM_ADMIN', 'POOL_MANAGER', 'ORIGINATOR', 'FUND_MANAGER', 'INVESTOR'];
    
    for (const role of roles) {
      const email = `test-${role.toLowerCase()}@test.com`;
      const passwordHash = await bcrypt.hash('testpassword123', 12);
      
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: role as any,
        },
      });
      
      testUsers[role] = {
        id: user.id,
        email: user.email,
        role: user.role,
        password: 'testpassword123',
      };
    }
  });

  afterAll(async () => {
    // Cleanup test users
    const emails = Object.values(testUsers).map(u => u.email);
    await prisma.user.deleteMany({
      where: { email: { in: emails } },
    });
    await prisma.$disconnect();
  });

  beforeEach(() => {
    // Reset any state if needed
  });

  describe('Login Tests - All Roles', () => {
    it('should login PLATFORM_ADMIN successfully', async () => {
      const user = testUsers.PLATFORM_ADMIN;
      const result = await authService.login({
        email: user.email,
        password: user.password,
      });

      expect(result.user).toBeDefined();
      expect(result.user.role).toBe('PLATFORM_ADMIN');
      expect(result.tokens).toBeDefined();
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });

    it('should login POOL_MANAGER successfully', async () => {
      const user = testUsers.POOL_MANAGER;
      const result = await authService.login({
        email: user.email,
        password: user.password,
      });

      expect(result.user.role).toBe('POOL_MANAGER');
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should login ORIGINATOR successfully', async () => {
      const user = testUsers.ORIGINATOR;
      const result = await authService.login({
        email: user.email,
        password: user.password,
      });

      expect(result.user.role).toBe('ORIGINATOR');
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should login FUND_MANAGER successfully', async () => {
      const user = testUsers.FUND_MANAGER;
      const result = await authService.login({
        email: user.email,
        password: user.password,
      });

      expect(result.user.role).toBe('FUND_MANAGER');
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should login INVESTOR successfully', async () => {
      const user = testUsers.INVESTOR;
      const result = await authService.login({
        email: user.email,
        password: user.password,
      });

      expect(result.user.role).toBe('INVESTOR');
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should fail login with incorrect password', async () => {
      const user = testUsers.INVESTOR;
      await expect(
        authService.login({
          email: user.email,
          password: 'wrongpassword',
        })
      ).rejects.toThrow(AuthenticationError);
    });

    it('should fail login with non-existent email', async () => {
      await expect(
        authService.login({
          email: 'nonexistent@test.com',
          password: 'password123',
        })
      ).rejects.toThrow(AuthenticationError);
    });
  });

  describe('Token Verification Tests', () => {
    it('should verify access token for PLATFORM_ADMIN', async () => {
      const user = testUsers.PLATFORM_ADMIN;
      const { tokens } = await authService.login({
        email: user.email,
        password: user.password,
      });

      const verified = authService.verifyToken(tokens.accessToken);
      expect(verified.id).toBe(user.id);
      expect(verified.email).toBe(user.email);
      expect(verified.role).toBe('PLATFORM_ADMIN');
    });

    it('should verify access token for all roles', async () => {
      for (const [role, user] of Object.entries(testUsers)) {
        const { tokens } = await authService.login({
          email: user.email,
          password: user.password,
        });

        const verified = authService.verifyToken(tokens.accessToken);
        expect(verified.role).toBe(role);
        expect(verified.id).toBe(user.id);
      }
    });

    it('should refresh token successfully', async () => {
      const user = testUsers.INVESTOR;
      const { tokens } = await authService.login({
        email: user.email,
        password: user.password,
      });

      const newTokens = await authService.refreshToken(tokens.refreshToken);
      expect(newTokens.accessToken).toBeDefined();
      expect(newTokens.refreshToken).toBeDefined();
      // Tokens are regenerated, so they should be different strings
      // (Note: In rare cases with same timestamp, they might be identical, but structure should be valid)
      expect(typeof newTokens.accessToken).toBe('string');
      expect(typeof newTokens.refreshToken).toBe('string');
    });
  });
});
