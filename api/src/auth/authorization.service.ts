import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { expandLegacyPermissions } from './permission-catalog';

type AuthorizationClient = PrismaService | Prisma.TransactionClient;

interface PermissionEntry {
  code: string;
  isActive: boolean;
}

interface UserRoleEntry {
  expiresAt: Date | null;
  role: {
    code: string;
    isActive: boolean;
    rolePermissions: Array<{ permission: PermissionEntry }>;
  };
}

interface UserPermissionEntry {
  allowed: boolean;
  expiresAt: Date | null;
  permission: PermissionEntry;
}

interface UserWithAccessData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  deletedAt: Date | null;
  userRoles: UserRoleEntry[];
  directPermissions: UserPermissionEntry[];
  staffMembers: Array<{ clinicId: string }>;
}

export interface EffectiveAccess {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
  clinicId: string | null;
}

@Injectable()
export class AuthorizationService {
  constructor(private readonly prisma: PrismaService) {}

  async getEffectiveAccess(
    userId: string,
    client: AuthorizationClient = this.prisma,
  ): Promise<EffectiveAccess> {
    const user = await client.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
        directPermissions: { include: { permission: true } },
        staffMembers: { select: { clinicId: true } },
      },
    });

    if (!user) {
      return this.emptyAccess(userId);
    }

    return this.compute(user as UserWithAccessData);
  }

  async hasAllPermissions(
    userId: string,
    permissions: string[],
    client: AuthorizationClient = this.prisma,
  ): Promise<boolean> {
    if (permissions.length === 0) return true;
    const access = await this.getEffectiveAccess(userId, client);
    if (!access.isActive) return false;
    return permissions.every((permission) =>
      access.permissions.includes(permission),
    );
  }

  async hasAnyPermission(
    userId: string,
    permissions: string[],
    client: AuthorizationClient = this.prisma,
  ): Promise<boolean> {
    if (permissions.length === 0) return true;
    const access = await this.getEffectiveAccess(userId, client);
    if (!access.isActive) return false;
    return permissions.some((permission) =>
      access.permissions.includes(permission),
    );
  }

  /**
   * Counts active users whose effective permissions include every required
   * permission. Loads all candidate users in a single query and evaluates
   * the effective permissions in memory, avoiding N+1 getEffectiveAccess
   * calls.
   */
  async countUsersWithAllPermissions(
    required: string[],
    client: AuthorizationClient = this.prisma,
  ): Promise<number> {
    if (required.length === 0) return 0;
    const users = (await client.user.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        status: true,
        deletedAt: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
        directPermissions: { include: { permission: true } },
        staffMembers: { select: { clinicId: true } },
      },
    })) as unknown as UserWithAccessData[];

    let count = 0;
    for (const user of users) {
      const access = this.compute(user);
      if (
        access.isActive &&
        required.every((permission) =>
          access.permissions.includes(permission),
        )
      ) {
        count++;
      }
    }
    return count;
  }

  async revokeActiveSessions(
    userId: string,
    client: AuthorizationClient = this.prisma,
  ): Promise<void> {
    await client.session.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  }

  private compute(user: UserWithAccessData): EffectiveAccess {
    if (user.status !== 'ACTIVE' || user.deletedAt) {
      return this.emptyAccess(user.id, user);
    }

    const now = new Date();
    const activeRoleEntries = user.userRoles.filter(
      (userRole) =>
        userRole.role.isActive &&
        (!userRole.expiresAt || userRole.expiresAt > now),
    );
    const roles = activeRoleEntries.map((userRole) => userRole.role.code);

    const granted = new Set<string>();
    for (const userRole of activeRoleEntries) {
      for (const rolePermission of userRole.role.rolePermissions) {
        if (rolePermission.permission.isActive) {
          granted.add(rolePermission.permission.code);
        }
      }
    }

    const directEntries = user.directPermissions.filter(
      (permission) =>
        permission.permission.isActive &&
        (!permission.expiresAt || permission.expiresAt > now),
    );

    for (const permission of directEntries) {
      if (permission.allowed) granted.add(permission.permission.code);
    }

    const denied = new Set<string>();
    for (const permission of directEntries) {
      if (!permission.allowed) denied.add(permission.permission.code);
    }

    const permissions = new Set(expandLegacyPermissions(granted));
    for (const permission of expandLegacyPermissions(denied)) {
      permissions.delete(permission);
    }

    return {
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      isActive: true,
      roles,
      permissions: [...permissions].sort(),
      clinicId: user.staffMembers[0]?.clinicId ?? null,
    };
  }

  private emptyAccess(
    userId: string,
    user?: Partial<UserWithAccessData>,
  ): EffectiveAccess {
    return {
      userId,
      email: user?.email ?? '',
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      isActive: false,
      roles: [],
      permissions: [],
      clinicId: user?.staffMembers?.[0]?.clinicId ?? null,
    };
  }
}
