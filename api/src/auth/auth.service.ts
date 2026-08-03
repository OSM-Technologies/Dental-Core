import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { ConfigService } from '../config/config.service';
import type { Prisma } from '../generated/prisma/client';
import { LoginInput, RefreshInput } from './dto/auth.input';
import { AuthPayload, UserPayload } from './dto/auth.payload';
import {
  AuthorizationService,
  type EffectiveAccess,
} from './authorization.service';

interface RefreshTokenPayload {
  sub?: unknown;
  type?: unknown;
  sessionId?: unknown;
}

type SessionTokenClient = PrismaService | Prisma.TransactionClient;

type RefreshResult =
  | { authPayload: AuthPayload; error?: never }
  | { authPayload?: never; error: UnauthorizedException };

@Injectable()
export class AuthService {
  private readonly jwtAccessSecret: string;
  private readonly jwtRefreshSecret: string;
  private readonly jwtAccessExpires: string;
  private readonly jwtRefreshExpires: string;
  private readonly maxLoginAttempts: number;
  private readonly lockoutDurationMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly authorizationService: AuthorizationService,
  ) {
    const jwt = this.configService.get('jwt');
    this.jwtAccessSecret = jwt.accessSecret;
    this.jwtRefreshSecret = jwt.refreshSecret;
    this.jwtAccessExpires = jwt.accessExpires;
    this.jwtRefreshExpires = jwt.refreshExpires;

    const security = this.configService.get('security');
    this.maxLoginAttempts = security.maxLoginAttempts;
    this.lockoutDurationMs = security.lockoutDurationMinutes * 60 * 1000;
  }

  async login(input: LoginInput): Promise<AuthPayload> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        credential: true,
      },
    });

    if (!user?.credential)
      throw new UnauthorizedException('Invalid credentials');

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== 'ACTIVE')
      throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(
      input.password,
      user.credential.passwordHash,
    );
    if (!valid) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: { increment: 1 },
          ...(user.failedLoginCount >= this.maxLoginAttempts - 1
            ? { lockedUntil: new Date(Date.now() + this.lockoutDurationMs) }
            : {}),
        },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const access = await this.authorizationService.getEffectiveAccess(user.id);
    if (!access.isActive)
      throw new UnauthorizedException('Invalid credentials');

    const result = await this.prisma.$transaction(async (tx) => {
      const tokens = await this.generateTokens(
        user.id,
        user.email,
        access.roles,
        access.permissions,
        tx,
        access.clinicId,
      );

      await tx.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          failedLoginCount: 0,
          lockedUntil: null,
        },
      });
      await tx.auditLog.create({
        data: { userId: user.id, action: 'LOGIN_SUCCESS' },
      });

      return { tokens, mustChangePassword: user.credential?.mustChangePassword === true };
    });

    return this.buildPayload(result.tokens, access, result.mustChangePassword);
  }

  async refresh(input: RefreshInput): Promise<AuthPayload> {
    const refreshToken = input.refreshToken ?? '';
    const result = await this.prisma.$transaction<RefreshResult>(async (tx) => {
      let payload: RefreshTokenPayload;
      try {
        payload = await this.jwtService.verifyAsync(refreshToken, {
          secret: this.jwtRefreshSecret,
        });
      } catch {
        return { error: new UnauthorizedException('Invalid refresh token') };
      }

      if (payload.type !== 'refresh') {
        return { error: new UnauthorizedException('Invalid token type') };
      }

      if (
        typeof payload.sub !== 'string' ||
        typeof payload.sessionId !== 'string'
      ) {
        return { error: new UnauthorizedException('Invalid refresh token') };
      }

      const session = await tx.session.findUnique({
        where: { id: payload.sessionId },
      });
      if (
        !session ||
        session.userId !== payload.sub ||
        session.status !== 'ACTIVE'
      ) {
        return { error: new UnauthorizedException('Session revoked') };
      }

      const now = new Date();
      if (session.expiresAt < now) {
        await tx.session.update({
          where: { id: session.id },
          data: { status: 'EXPIRED' },
        });
        return { error: new UnauthorizedException('Session expired') };
      }

      const valid = await bcrypt.compare(
        refreshToken,
        session.refreshTokenHash,
      );
      if (!valid) {
        await tx.session.update({
          where: { id: session.id },
          data: { status: 'REVOKED', revokedAt: now },
        });
        return {
          error: new UnauthorizedException('Token mismatch — session revoked'),
        };
      }

      const access = await this.authorizationService.getEffectiveAccess(
        payload.sub,
        tx,
      );
      if (!access.isActive) {
        return { error: new UnauthorizedException('Invalid credentials') };
      }

      await tx.session.update({
        where: { id: session.id },
        data: { status: 'REVOKED', revokedAt: now, lastUsedAt: now },
      });
      const tokens = await this.generateTokens(
        access.userId,
        access.email,
        access.roles,
        access.permissions,
        tx,
        access.clinicId,
      );

      return { authPayload: this.buildPayload(tokens, access) };
    });

    if (result.error) throw result.error;
    return result.authPayload;
  }

  async logout(userId: string): Promise<boolean> {
    await this.authorizationService.revokeActiveSessions(userId);
    await this.prisma.auditLog.create({ data: { userId, action: 'LOGOUT' } });
    return true;
  }

  async getCurrentUser(userId: string): Promise<UserPayload> {
    const access = await this.authorizationService.getEffectiveAccess(userId);
    if (!access.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return {
      id: access.userId,
      email: access.email,
      firstName: access.firstName,
      lastName: access.lastName,
      roles: access.roles,
      permissions: access.permissions,
      clinicId: access.clinicId,
    };
  }

  async changeMyPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { credential: true },
    });
    if (!user)
      throw new UnauthorizedException('Invalid credentials');

    if (!user.credential) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const currentValid = await bcrypt.compare(
      currentPassword,
      user.credential.passwordHash,
    );
    if (!currentValid) {
      throw new UnauthorizedException('Invalid current password');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction(async (tx) => {
      await tx.credential.upsert({
        where: { userId },
        update: {
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
        },
        create: {
          userId,
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
        },
      });

      await tx.session.updateMany({
        where: { userId, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });

      await tx.auditLog.create({
        data: { userId, action: 'PASSWORD_CHANGED' },
      });
    });

    return true;
  }

  private async generateTokens(
    userId: string,
    email: string,
    roles: string[],
    permissions: string[],
    client: SessionTokenClient = this.prisma,
    clinicId?: string | null,
  ) {
    const ttlMs = this.parseDuration(this.jwtRefreshExpires);
    const session = await client.session.create({
      data: {
        userId,
        refreshTokenHash: `pending:${randomUUID()}`,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + ttlMs),
      },
      select: { id: true },
    });

    const payload = { sub: userId, email, roles, permissions, clinicId };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.jwtAccessSecret,
      expiresIn: this.jwtAccessExpires,
    } as JwtSignOptions);

    const refreshPayload = {
      sub: userId,
      type: 'refresh',
      sessionId: session.id,
    };
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.jwtRefreshSecret,
      expiresIn: this.jwtRefreshExpires,
    } as JwtSignOptions);

    const refreshHash = await bcrypt.hash(refreshToken, 12);

    await client.session.update({
      where: { id: session.id },
      data: { refreshTokenHash: refreshHash },
    });
    return { accessToken, refreshToken };
  }

  private buildPayload(
    tokens: { accessToken: string; refreshToken: string },
    access: EffectiveAccess,
    mustChangePassword = false,
  ): AuthPayload {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: access.userId,
        email: access.email,
        firstName: access.firstName,
        lastName: access.lastName,
        roles: access.roles,
        permissions: access.permissions,
        clinicId: access.clinicId,
      },
      mustChangePassword,
    };
  }

  private parseDuration(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return value * (multipliers[unit] || multipliers.d);
  }
}
