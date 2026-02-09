import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { UserRepository } from '../repositories/user.repository.js';
import { generateUserId } from '../utils/id-generator.js';
import { env } from '../config/env.js';
import { AuthenticationError, ValidationError, ConflictError } from '../utils/errors.js';
import { RegisterDto, LoginDto } from '../dto/auth.dto.js';
import { prisma } from '../config/database.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export class AuthService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async register(data: RegisterDto): Promise<AuthUser> {
    // Check if user already exists
    const existing = await this.userRepository.findByEmail(data.email);
    if (existing) {
      throw new ConflictError('User with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        id: generateUserId(),
        email: data.email,
        passwordHash,
        role: data.role,
      },
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  async login(data: LoginDto): Promise<{ user: AuthUser; tokens: AuthTokens }> {
    // Find user
    const user = await this.userRepository.findByEmail(data.email);
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Verify password
    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate tokens
    const tokens = this.generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      tokens,
    };
  }

  generateTokens(user: AuthUser): AuthTokens {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });

    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    return { accessToken, refreshToken };
  }

  verifyToken(token: string, isRefresh = false): AuthUser {
    try {
      const secret = isRefresh ? env.JWT_REFRESH_SECRET : env.JWT_SECRET;
      const decoded = jwt.verify(token, secret) as AuthUser;
      return decoded;
    } catch (error) {
      throw new AuthenticationError('Invalid or expired token');
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const user = this.verifyToken(refreshToken, true);
    
    // Verify user still exists
    const existing = await this.userRepository.findById(user.id);
    if (!existing) {
      throw new AuthenticationError('User not found');
    }

    return this.generateTokens(user);
  }
}
