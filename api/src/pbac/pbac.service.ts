import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '../auth/authorization.service';
import {
  PBAC_ADMIN_MINIMUM_PERMISSIONS,
  expandLegacyPermissions,
} from '../auth/permission-catalog';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import {
  CreateRoleInput,
  RolePermissionInput,
  UpdateRoleInput,
  UserPermissionInput,
  UserRoleInput,
} from './dto/pbac.input';
import {
  EffectivePermissionsPayload,
  PbacPermissionPayload,
  PbacRolePayload,
  PbacUserPayload,
} from './dto/pbac.payload';

type TxClient = Prisma.TransactionClient;

interface PermissionLike {
  id: string;
  code: string;
  name: string;
  module: string;
  action: string;
  isActive: boolean;
}

interface RoleWithPermissions {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  rolePermissions: Array<{ permission: PermissionLike }>;
}

@Injectable()
export class PbacService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async listRoles(): Promise<PbacRolePayload[]> {
    const roles = await this.prisma.role.findMany({
      include: { rolePermissions: { include: { permission: true } } },
      orderBy: [{ isSystem: 'desc' }, { code: 'asc' }],
    });
    return roles.map((role) => this.mapRole(role));
  }

  async listPermissions(): Promise<PbacPermissionPayload[]> {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }, { code: 'asc' }],
    });
    return permissions.map((permission) => this.mapPermission(permission));
  }

  async listUsers(): Promise<PbacUserPayload[]> {
    const users = await this.prisma.user.findMany({
      where: { deletedAt: null },
      include: { userRoles: { include: { role: true } } },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });
    const now = new Date();
    return users.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      roles: user.userRoles
        .filter(
          (userRole) =>
            userRole.role.isActive &&
            (!userRole.expiresAt || userRole.expiresAt > now),
        )
        .map((userRole) => userRole.role.code)
        .sort(),
    }));
  }

  async getEffectivePermissions(
    userId: string,
  ): Promise<EffectivePermissionsPayload> {
    return this.getEffectivePermissionsWithClient(userId, this.prisma);
  }

  async createRole(
    actorId: string,
    input: CreateRoleInput,
  ): Promise<PbacRolePayload> {
    return this.prisma.$transaction(async (tx) => {
      const code = this.normalizeRoleCode(input.code);
      const existing = await tx.role.findUnique({ where: { code } });
      if (existing) throw new BadRequestException('Role already exists');

      const role = await tx.role.create({
        data: {
          code,
          name: input.name.trim(),
          description: input.description?.trim(),
          isSystem: false,
          isActive: true,
        },
        include: { rolePermissions: { include: { permission: true } } },
      });
      await this.audit(tx, actorId, 'ROLE_CREATED', 'role', role.id, {
        roleCode: role.code,
      });
      return this.mapRole(role);
    });
  }

  async updateRole(
    actorId: string,
    id: string,
    input: UpdateRoleInput,
  ): Promise<PbacRolePayload> {
    return this.prisma.$transaction(async (tx) => {
      const role = await tx.role.findUnique({ where: { id } });
      if (!role) throw new NotFoundException('Role not found');

      const updated = await tx.role.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.description !== undefined
            ? { description: input.description?.trim() }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        include: { rolePermissions: { include: { permission: true } } },
      });
      await this.audit(tx, actorId, 'ROLE_UPDATED', 'role', id, {
        roleCode: updated.code,
        changes: input,
      });
      await this.revokeUsersWithRole(tx, updated.id);
      return this.mapRole(updated);
    });
  }

  async assignPermissionToRole(
    actorId: string,
    input: RolePermissionInput,
  ): Promise<PbacRolePayload> {
    return this.prisma.$transaction(async (tx) => {
      const { role, permission } = await this.findRoleAndPermission(tx, input);
      await tx.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
      await this.audit(
        tx,
        actorId,
        'ROLE_PERMISSION_ASSIGNED',
        'role',
        role.id,
        { roleCode: role.code, permissionCode: permission.code },
      );
      await this.revokeUsersWithRole(tx, role.id);
      return this.findRolePayload(tx, role.id);
    });
  }

  async removePermissionFromRole(
    actorId: string,
    input: RolePermissionInput,
  ): Promise<PbacRolePayload> {
    return this.prisma.$transaction(async (tx) => {
      const { role, permission } = await this.findRoleAndPermission(tx, input);
      await this.assertCanRemovePbacPermission(tx, permission.code);
      await tx.rolePermission.deleteMany({
        where: { roleId: role.id, permissionId: permission.id },
      });
      await this.audit(
        tx,
        actorId,
        'ROLE_PERMISSION_REMOVED',
        'role',
        role.id,
        { roleCode: role.code, permissionCode: permission.code },
      );
      await this.revokeUsersWithRole(tx, role.id);
      return this.findRolePayload(tx, role.id);
    });
  }

  async assignRoleToUser(
    actorId: string,
    input: UserRoleInput,
  ): Promise<EffectivePermissionsPayload> {
    return this.prisma.$transaction(async (tx) => {
      const user = await this.findUser(tx, input.userId);
      const role = await this.findRole(tx, input.roleCode);
      await this.assertNoSelfEscalationByRole(tx, actorId, user.id, role.id);

      await tx.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: { expiresAt: null, assignedById: actorId },
        create: { userId: user.id, roleId: role.id, assignedById: actorId },
      });
      await this.audit(tx, actorId, 'USER_ROLE_ASSIGNED', 'user', user.id, {
        roleCode: role.code,
      });
      await this.authorizationService.revokeActiveSessions(user.id, tx);
      return this.getEffectivePermissionsWithClient(user.id, tx);
    });
  }

  async removeRoleFromUser(
    actorId: string,
    input: UserRoleInput,
  ): Promise<EffectivePermissionsPayload> {
    return this.prisma.$transaction(async (tx) => {
      const user = await this.findUser(tx, input.userId);
      const role = await this.findRoleWithPermissions(tx, input.roleCode);
      const rolePermissionCodes = role.rolePermissions.map(
        (rolePermission) => rolePermission.permission.code,
      );
      if (rolePermissionCodes.some((code) => this.isPbacMinimum(code))) {
        await this.assertUserIsNotLastPbacAdmin(tx, user.id);
      }

      await tx.userRole.deleteMany({
        where: { userId: user.id, roleId: role.id },
      });
      await this.audit(tx, actorId, 'USER_ROLE_REMOVED', 'user', user.id, {
        roleCode: role.code,
      });
      await this.authorizationService.revokeActiveSessions(user.id, tx);
      return this.getEffectivePermissionsWithClient(user.id, tx);
    });
  }

  async assignUserPermission(
    actorId: string,
    input: UserPermissionInput,
  ): Promise<EffectivePermissionsPayload> {
    return this.prisma.$transaction(async (tx) => {
      const user = await this.findUser(tx, input.userId);
      const permission = await this.findPermission(tx, input.permissionCode);
      if (input.allowed) {
        await this.assertNoSelfEscalationByPermission(
          tx,
          actorId,
          user.id,
          permission.code,
        );
      } else if (this.isPbacMinimum(permission.code)) {
        await this.assertUserIsNotLastPbacAdmin(tx, user.id);
      }

      await tx.userPermission.upsert({
        where: {
          userId_permissionId: {
            userId: user.id,
            permissionId: permission.id,
          },
        },
        update: {
          allowed: input.allowed,
          expiresAt: null,
          assignedById: actorId,
        },
        create: {
          userId: user.id,
          permissionId: permission.id,
          allowed: input.allowed,
          assignedById: actorId,
        },
      });
      await this.audit(
        tx,
        actorId,
        'USER_PERMISSION_ASSIGNED',
        'user',
        user.id,
        { permissionCode: permission.code, allowed: input.allowed },
      );
      await this.authorizationService.revokeActiveSessions(user.id, tx);
      return this.getEffectivePermissionsWithClient(user.id, tx);
    });
  }

  async removeUserPermission(
    actorId: string,
    userId: string,
    permissionCode: string,
  ): Promise<EffectivePermissionsPayload> {
    return this.prisma.$transaction(async (tx) => {
      const user = await this.findUser(tx, userId);
      const permission = await this.findPermission(tx, permissionCode);
      if (this.isPbacMinimum(permission.code)) {
        await this.assertUserIsNotLastPbacAdmin(tx, user.id);
      }

      await tx.userPermission.deleteMany({
        where: { userId: user.id, permissionId: permission.id },
      });
      await this.audit(
        tx,
        actorId,
        'USER_PERMISSION_REMOVED',
        'user',
        user.id,
        { permissionCode: permission.code },
      );
      await this.authorizationService.revokeActiveSessions(user.id, tx);
      return this.getEffectivePermissionsWithClient(user.id, tx);
    });
  }

  private async getEffectivePermissionsWithClient(
    userId: string,
    client: PrismaService | TxClient,
  ): Promise<EffectivePermissionsPayload> {
    const [access, directPermissions] = await Promise.all([
      this.authorizationService.getEffectiveAccess(userId, client),
      client.userPermission.findMany({
        where: { userId },
        include: { permission: true },
        orderBy: { assignedAt: 'desc' },
      }),
    ]);

    return {
      userId: access.userId,
      email: access.email,
      isActive: access.isActive,
      roles: access.roles,
      permissions: access.permissions,
      directPermissions: directPermissions.map((directPermission) => ({
        code: directPermission.permission.code,
        allowed: directPermission.allowed,
      })),
    };
  }

  private async findRoleAndPermission(
    tx: TxClient,
    input: RolePermissionInput,
  ) {
    const [role, permission] = await Promise.all([
      this.findRole(tx, input.roleCode),
      this.findPermission(tx, input.permissionCode),
    ]);
    return { role, permission };
  }

  private async findRolePayload(
    tx: TxClient,
    roleId: string,
  ): Promise<PbacRolePayload> {
    const role = await tx.role.findUnique({
      where: { id: roleId },
      include: { rolePermissions: { include: { permission: true } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    return this.mapRole(role);
  }

  private async findUser(tx: TxClient, userId: string) {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) throw new NotFoundException('User not found');
    return user;
  }

  private async findRole(tx: TxClient, roleCode: string) {
    const role = await tx.role.findUnique({
      where: { code: this.normalizeRoleCode(roleCode) },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  private async findRoleWithPermissions(tx: TxClient, roleCode: string) {
    const role = await tx.role.findUnique({
      where: { code: this.normalizeRoleCode(roleCode) },
      include: { rolePermissions: { include: { permission: true } } },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  private async findPermission(tx: TxClient, permissionCode: string) {
    const permission = await tx.permission.findUnique({
      where: { code: permissionCode },
    });
    if (!permission || !permission.isActive) {
      throw new NotFoundException('Permission not found');
    }
    return permission;
  }

  private async revokeUsersWithRole(tx: TxClient, roleId: string) {
    const userRoles = await tx.userRole.findMany({
      where: { roleId },
      select: { userId: true },
    });
    for (const userRole of userRoles) {
      await this.authorizationService.revokeActiveSessions(userRole.userId, tx);
    }
  }

  private async assertNoSelfEscalationByRole(
    tx: TxClient,
    actorId: string,
    targetUserId: string,
    roleId: string,
  ) {
    if (actorId !== targetUserId) return;

    const [actorAccess, role] = await Promise.all([
      this.authorizationService.getEffectiveAccess(actorId, tx),
      tx.role.findUnique({
        where: { id: roleId },
        include: { rolePermissions: { include: { permission: true } } },
      }),
    ]);
    const actorPermissions = new Set(actorAccess.permissions);
    const rolePermissions = expandLegacyPermissions(
      role?.rolePermissions.map(
        (rolePermission) => rolePermission.permission.code,
      ) ?? [],
    );
    const escalated = rolePermissions.filter(
      (permission) => !actorPermissions.has(permission),
    );
    if (escalated.length === 0) return;

    await this.auditBlockedEscalation(actorId, {
      roleId,
      deniedPermissions: escalated,
    });
    throw new ForbiddenException('Self-escalation is not allowed');
  }

  private async assertNoSelfEscalationByPermission(
    tx: TxClient,
    actorId: string,
    targetUserId: string,
    permissionCode: string,
  ) {
    if (actorId !== targetUserId) return;

    const actorAccess = await this.authorizationService.getEffectiveAccess(
      actorId,
      tx,
    );
    if (actorAccess.permissions.includes(permissionCode)) return;

    await this.auditBlockedEscalation(actorId, {
      permissionCode,
    });
    throw new ForbiddenException('Self-escalation is not allowed');
  }

  private async assertCanRemovePbacPermission(
    tx: TxClient,
    permissionCode: string,
  ) {
    if (!this.isPbacMinimum(permissionCode)) return;
    const adminCount = await this.countPbacAdmins(tx);
    if (adminCount > 1) return;
    throw new ForbiddenException('Cannot remove the last PBAC administrator');
  }

  private async assertUserIsNotLastPbacAdmin(tx: TxClient, userId: string) {
    const access = await this.authorizationService.getEffectiveAccess(
      userId,
      tx,
    );
    if (!this.hasMinimumPbacAdminPermissions(access.permissions)) return;

    const adminCount = await this.countPbacAdmins(tx);
    if (adminCount > 1) return;
    throw new ForbiddenException('Cannot remove the last PBAC administrator');
  }

  private async countPbacAdmins(tx: TxClient): Promise<number> {
    const users = await tx.user.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    let count = 0;
    for (const user of users) {
      const access = await this.authorizationService.getEffectiveAccess(
        user.id,
        tx,
      );
      if (this.hasMinimumPbacAdminPermissions(access.permissions)) count++;
    }
    return count;
  }

  private hasMinimumPbacAdminPermissions(permissions: string[]): boolean {
    return PBAC_ADMIN_MINIMUM_PERMISSIONS.every((permission) =>
      permissions.includes(permission),
    );
  }

  private isPbacMinimum(permissionCode: string): boolean {
    return (PBAC_ADMIN_MINIMUM_PERMISSIONS as readonly string[]).includes(
      permissionCode,
    );
  }

  private async audit(
    tx: TxClient,
    actorId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    metadata: Record<string, unknown>,
  ) {
    await tx.auditLog.create({
      data: {
        userId: actorId,
        action: action as never,
        resourceType,
        resourceId,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }

  private async auditBlockedEscalation(
    actorId: string,
    metadata: Record<string, unknown>,
  ) {
    await this.prisma.auditLog.create({
      data: {
        userId: actorId,
        action: 'PBAC_ESCALATION_BLOCKED' as never,
        resourceType: 'user',
        resourceId: actorId,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }

  private normalizeRoleCode(code: string): string {
    return code.trim().toUpperCase().replace(/\s+/g, '_');
  }

  private mapRole(role: RoleWithPermissions): PbacRolePayload {
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description ?? undefined,
      isSystem: role.isSystem,
      isActive: role.isActive,
      permissions: role.rolePermissions
        .map((rolePermission) => this.mapPermission(rolePermission.permission))
        .sort((a, b) => a.code.localeCompare(b.code)),
    };
  }

  private mapPermission(permission: PermissionLike): PbacPermissionPayload {
    return {
      id: permission.id,
      code: permission.code,
      name: permission.name,
      module: permission.module,
      action: permission.action,
      isActive: permission.isActive,
    };
  }
}
