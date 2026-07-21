import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { LoginInput, RefreshInput } from './dto/auth.input';
import { AuthPayload } from './dto/auth.payload';

interface UserRoleEntry {
  role: {
    code: string;
    isActive: boolean;
    rolePermissions: Array<{ permission: { code: string } }>;
  };
  expiresAt: Date | null;
}

interface UserPermissionEntry {
  allowed: boolean;
  permission: { code: string };
}

interface UserWithPermissions {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userRoles: UserRoleEntry[];
  directPermissions: UserPermissionEntry[];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(input: LoginInput): Promise<AuthPayload> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        credential: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
        directPermissions: { include: { permission: true } },
      },
    });

    // Prevent user enumeration — same message for all failures
    if (!user?.credential)
      throw new UnauthorizedException('Invalid credentials');

    // Check lockout before anything else
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Unified message — don't leak account status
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
          // Lock after 5 failed attempts for 15 minutes
          ...(user.failedLoginCount >= 4
            ? { lockedUntil: new Date(Date.now() + 15 * 60 * 1000) }
            : {}),
        },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const perms = this.computeEffectivePermissions(user);
    const tokens = await this.generateTokens(
      user.id,
      user.email,
      perms.roles,
      perms.perms,
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockedUntil: null },
    });
    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'LOGIN_SUCCESS' },
    });

    return this.buildPayload(tokens, user, perms);
  }

  async refresh(input: RefreshInput): Promise<AuthPayload> {
    let payload: { sub: string; type: string };
    try {
      payload = await this.jwtService.verifyAsync(input.refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.type !== 'refresh')
      throw new UnauthorizedException('Invalid token type');

    const session = await this.prisma.session.findFirst({
      where: { userId: payload.sub, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (!session) throw new UnauthorizedException('Session revoked');

    // Check session expiration
    if (session.expiresAt < new Date()) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { status: 'EXPIRED' },
      });
      throw new UnauthorizedException('Session expired');
    }

    const valid = await bcrypt.compare(
      input.refreshToken,
      session.refreshTokenHash,
    );
    if (!valid) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      throw new UnauthorizedException('Token mismatch — session revoked');
    }

    // Revoke old session (rotation)
    await this.prisma.session.update({
      where: { id: session.id },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
        directPermissions: { include: { permission: true } },
      },
    });

    if (!user || user.status !== 'ACTIVE')
      throw new UnauthorizedException('Invalid credentials');

    const perms = this.computeEffectivePermissions(user);
    const tokens = await this.generateTokens(
      user.id,
      user.email,
      perms.roles,
      perms.perms,
    );
    return this.buildPayload(tokens, user, perms);
  }

  async logout(userId: string): Promise<boolean> {
    await this.prisma.session.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
    await this.prisma.auditLog.create({ data: { userId, action: 'LOGOUT' } });
    return true;
  }

  // ─── private ───

  private async generateTokens(
    userId: string,
    email: string,
    roles: string[],
    permissions: string[],
  ) {
    const payload = { sub: userId, email, roles, permissions };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    } as JwtSignOptions);

    const refreshPayload = { sub: userId, type: 'refresh' };
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    } as JwtSignOptions);

    // Consistent bcrypt rounds (12)
    const refreshHash = await bcrypt.hash(refreshToken, 12);

    // Session expiry matches JWT_REFRESH_EXPIRES
    const ttlMs = this.parseDuration(process.env.JWT_REFRESH_EXPIRES || '7d');

    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash: refreshHash,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });
    return { accessToken, refreshToken };
  }

  private buildPayload(
    tokens: { accessToken: string; refreshToken: string },
    user: UserWithPermissions,
    perms: { roles: string[]; perms: string[] },
  ): AuthPayload {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: perms.roles,
        permissions: perms.perms,
      },
    };
  }

  private computeEffectivePermissions(user: UserWithPermissions): {
    roles: string[];
    perms: string[];
  } {
    const roles: string[] = user.userRoles
      .filter(
        (ur: UserRoleEntry) =>
          (!ur.expiresAt || ur.expiresAt > new Date()) && ur.role.isActive,
      )
      .map((ur: UserRoleEntry) => ur.role.code);

    const rolePerms = new Set(
      user.userRoles
        .filter(
          (ur: UserRoleEntry) =>
            (!ur.expiresAt || ur.expiresAt > new Date()) && ur.role.isActive,
        )
        .flatMap((ur: UserRoleEntry) =>
          ur.role.rolePermissions.map((rp) => rp.permission.code),
        ),
    );

    const denied = new Set(
      user.directPermissions
        .filter((up: UserPermissionEntry) => !up.allowed)
        .map((up: UserPermissionEntry) => up.permission.code),
    );

    const extra = new Set(
      user.directPermissions
        .filter((up: UserPermissionEntry) => up.allowed)
        .map((up: UserPermissionEntry) => up.permission.code),
    );

    const effective = new Set([...rolePerms, ...extra]);
    for (const d of denied) effective.delete(d);

    return { roles, perms: [...effective] };
  }

  // Parse duration strings like "15m", "7d", "2h" to milliseconds
  private parseDuration(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000; // default 7d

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
