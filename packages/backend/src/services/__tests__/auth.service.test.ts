import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from '../auth.service.js';
import { AuthenticationError, ConflictError } from '../../utils/errors.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Mock dependencies
vi.mock('../../repositories/user.repository.js', () => ({
  UserRepository: vi.fn().mockImplementation(() => ({
    findByEmail: vi.fn(),
    findById: vi.fn(),
  })),
}));

vi.mock('../../config/database.js', () => ({
  prisma: {
    user: {
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn(),
    verify: vi.fn(),
  },
}));

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
    vi.clearAllMocks();
  });

  describe('register', () => {
    const validData = {
      email: 'test@example.com',
      password: 'password123',
      role: 'INVESTOR' as const,
    };

    it('should register user successfully', async () => {
      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(null), // User doesn't exist
      };
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      vi.mocked(bcrypt.hash).mockResolvedValue('hashed_password' as any);

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.user.create).mockResolvedValue({
        id: 'user_123',
        email: validData.email,
        role: validData.role,
        passwordHash: 'hashed_password',
      } as any);

      const result = await service.register(validData);

      expect(result).toEqual({
        id: 'user_123',
        email: validData.email,
        role: validData.role,
      });
      expect(bcrypt.hash).toHaveBeenCalledWith(validData.password, 12);
    });

    it('should throw ConflictError if user already exists', async () => {
      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue({ id: 'existing_user' }),
      };
      
      // Reset the mock implementation
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);
      
      // Create new service instance to use the mocked repository
      const testService = new AuthService();
      
      await expect(testService.register(validData)).rejects.toThrow(ConflictError);
    });

    it('should hash password with salt rounds 12', async () => {
      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(null),
      };
      
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed_password' as any);

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.user.create).mockResolvedValue({
        id: 'user_123',
        email: validData.email,
        role: validData.role,
      } as any);

      const testService = new AuthService();
      await testService.register(validData);

      expect(bcrypt.hash).toHaveBeenCalledWith(validData.password, 12);
    });
  });

  describe('login', () => {
    const loginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully', async () => {
      const mockUser = {
        id: 'user_123',
        email: loginData.email,
        role: 'INVESTOR',
        passwordHash: 'hashed_password',
      };

      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(mockUser),
      };
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      vi.mocked(bcrypt.compare).mockResolvedValue(true as any);

      const { prisma } = await import('../../config/database.js');
      vi.mocked(prisma.user.update).mockResolvedValue(mockUser as any);

      // Mock jwt.sign to return different values
      let callCount = 0;
      vi.mocked(jwt.sign).mockImplementation(() => {
        callCount++;
        return callCount === 1 ? 'access_token' : 'refresh_token';
      });

      const testService = new AuthService();
      const result = await testService.login(loginData);

      expect(result.user).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        role: mockUser.role,
      });
      expect(result.tokens).toBeDefined();
      expect(bcrypt.compare).toHaveBeenCalledWith(loginData.password, mockUser.passwordHash);
    });

    it('should throw AuthenticationError if user does not exist', async () => {
      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(null),
      };
      
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);
      
      const testService = new AuthService();
      await expect(testService.login(loginData)).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError if password is incorrect', async () => {
      const mockUser = {
        id: 'user_123',
        email: loginData.email,
        passwordHash: 'hashed_password',
      };

      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(mockUser),
      };
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      vi.mocked(bcrypt.compare).mockResolvedValue(false as any);

      await expect(service.login(loginData)).rejects.toThrow(AuthenticationError);
    });

    it('should update lastLoginAt on successful login', async () => {
      const mockUser = {
        id: 'user_123',
        email: loginData.email,
        role: 'INVESTOR',
        passwordHash: 'hashed_password',
      };

      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findByEmail: vi.fn().mockResolvedValue(mockUser),
      };
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      vi.mocked(bcrypt.compare).mockResolvedValue(true as any);

      const { prisma } = await import('../../config/database.js');
      const updateSpy = vi.fn().mockResolvedValue(mockUser);
      vi.mocked(prisma.user.update).mockImplementation(updateSpy as any);

      vi.mocked(jwt.sign).mockReturnValue('token' as any);

      await service.login(loginData);

      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { lastLoginAt: expect.any(Date) },
      });
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        role: 'INVESTOR',
      };

      vi.mocked(jwt.verify).mockReturnValue(mockUser as any);

      const result = service.verifyToken('valid_token');

      expect(result).toEqual(mockUser);
      expect(jwt.verify).toHaveBeenCalledWith('valid_token', expect.any(String));
    });

    it('should throw AuthenticationError for invalid token', () => {
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => service.verifyToken('invalid_token')).toThrow(AuthenticationError);
    });

    it('should use refresh secret when isRefresh is true', () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        role: 'INVESTOR',
      };

      vi.mocked(jwt.verify).mockReturnValue(mockUser as any);

      service.verifyToken('refresh_token', true);

      expect(jwt.verify).toHaveBeenCalledWith('refresh_token', expect.any(String));
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        role: 'INVESTOR',
      };

      vi.mocked(jwt.verify).mockReturnValue(mockUser as any);

      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findById: vi.fn().mockResolvedValue({ id: mockUser.id }),
      };
      
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      // Mock jwt.sign to return different values on each call
      let callCount = 0;
      vi.mocked(jwt.sign).mockImplementation(() => {
        callCount++;
        return callCount === 1 ? 'new_access_token' : 'new_refresh_token';
      });

      const testService = new AuthService();
      const result = await testService.refreshToken('refresh_token');

      expect(result).toEqual({
        accessToken: 'new_access_token',
        refreshToken: 'new_refresh_token',
      });
    });

    it('should throw AuthenticationError if user no longer exists', async () => {
      const mockUser = {
        id: 'user_123',
        email: 'test@example.com',
        role: 'INVESTOR',
      };

      vi.mocked(jwt.verify).mockReturnValue(mockUser as any);

      const { UserRepository } = await import('../../repositories/user.repository.js');
      const mockUserRepository = {
        findById: vi.fn().mockResolvedValue(null),
      };
      
      vi.mocked(UserRepository).mockImplementation(() => mockUserRepository as any);

      const testService = new AuthService();
      await expect(testService.refreshToken('refresh_token')).rejects.toThrow(AuthenticationError);
    });
  });
});
