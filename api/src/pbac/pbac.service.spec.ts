import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PbacService } from './pbac.service';
import { AuthorizationService } from '../auth/authorization.service';
import { PBAC_ADMIN_MINIMUM_PERMISSIONS } from '../auth/permission-catalog';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

const mockTx = {
  role: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  permission: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  userRole: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
  rolePermission: {
    upsert: jest.fn(),
    deleteMany: jest.fn(),
    findMany: jest.fn(),
  },
  userPermission: {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
  session: {
    updateMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
};

const mockPrisma: Record<string, unknown> = {
  ...mockTx,
  $transaction: jest.fn(async (callback: (tx: typeof mockTx) => unknown) =>
    callback(mockTx),
  ),
};

const mockAuthorizationService = {
  getEffectiveAccess: jest.fn(),
  revokeActiveSessions: jest.fn(),
  countUsersWithAllPermissions: jest.fn(),
};

function mockPermission(overrides: Record<string, unknown> = {}) {
  return {
    id: 'perm-1',
    code: 'role.read',
    name: 'Read Roles',
    module: 'role',
    action: 'read',
    isActive: true,
    ...overrides,
  };
}

function mockRole(overrides: Record<string, unknown> = {}) {
  return {
    id: 'role-1',
    code: 'TEST_ROLE',
    name: 'Test Role',
    description: null,
    isSystem: false,
    isActive: true,
    rolePermissions: [],
    ...overrides,
  };
}

function mockUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'test@dc.com',
    firstName: 'Test',
    lastName: 'User',
    status: 'ACTIVE',
    deletedAt: null,
    userRoles: [],
    ...overrides,
  };
}

async function createService() {
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      PbacService,
      { provide: PrismaService, useValue: mockPrisma },
      { provide: AuthorizationService, useValue: mockAuthorizationService },
    ],
  }).compile();
  return module.get<PbacService>(PbacService);
}

describe('PbacService', () => {
  let service: PbacService;

  beforeEach(async () => {
    jest.clearAllMocks();

    mockTx.role.findMany.mockResolvedValue([]);
    mockTx.role.findUnique.mockResolvedValue(null);
    mockTx.role.create.mockResolvedValue(null);
    mockTx.role.update.mockResolvedValue(null);
    mockTx.permission.findMany.mockResolvedValue([]);
    mockTx.permission.findUnique.mockResolvedValue(null);
    mockTx.user.findMany.mockResolvedValue([]);
    mockTx.user.findUnique.mockResolvedValue(null);
    mockTx.userRole.findMany.mockResolvedValue([]);
    mockTx.userRole.upsert.mockResolvedValue({});
    mockTx.userRole.deleteMany.mockResolvedValue({ count: 0 });
    mockTx.rolePermission.upsert.mockResolvedValue({});
    mockTx.rolePermission.deleteMany.mockResolvedValue({ count: 0 });
    mockTx.userPermission.findMany.mockResolvedValue([]);
    mockTx.userPermission.upsert.mockResolvedValue({});
    mockTx.userPermission.deleteMany.mockResolvedValue({ count: 0 });
    mockTx.auditLog.create.mockResolvedValue({});
    mockTx.session.updateMany.mockResolvedValue({ count: 0 });

    mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
      userId: 'user-1',
      email: 'test@dc.com',
      isActive: true,
      roles: [],
      permissions: [],
    });
    mockAuthorizationService.revokeActiveSessions.mockResolvedValue(undefined);
    mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);

    service = await createService();
  });

  // ══════════════════════════════════════════════════════════
  // LIST ROLES
  // ══════════════════════════════════════════════════════════

  describe('listRoles', () => {
    it('returns mapped roles sorted by system desc then code asc', async () => {
      const systemRole = { ...mockRole({ id: 'r1', code: 'ADMIN', isSystem: true }) };
      const customRole = { ...mockRole({ id: 'r2', code: 'CUSTOM', isSystem: false }) };
      mockTx.role.findMany.mockResolvedValue([systemRole, customRole]);

      const result = await service.listRoles();

      expect(result).toHaveLength(2);
      expect(result[0].code).toBe('ADMIN');
      expect(result[1].code).toBe('CUSTOM');
    });

    it('returns empty array when no roles exist', async () => {
      mockTx.role.findMany.mockResolvedValue([]);
      const result = await service.listRoles();
      expect(result).toEqual([]);
    });

    it('maps permissions within each role', async () => {
      const perm = mockPermission();
      const role = {
        ...mockRole(),
        rolePermissions: [{ permission: perm }],
      };
      mockTx.role.findMany.mockResolvedValue([role]);

      const result = await service.listRoles();
      expect(result[0].permissions).toHaveLength(1);
      expect(result[0].permissions[0].code).toBe('role.read');
    });
  });

  // ══════════════════════════════════════════════════════════
  // LIST PERMISSIONS
  // ══════════════════════════════════════════════════════════

  describe('listPermissions', () => {
    it('returns all permissions sorted', async () => {
      const p1 = mockPermission({ id: 'p1', code: 'dashboard.read', module: 'dashboard' });
      const p2 = mockPermission({ id: 'p2', code: 'patient.read', module: 'patient' });
      mockTx.permission.findMany.mockResolvedValue([p1, p2]);

      const result = await service.listPermissions();
      expect(result).toHaveLength(2);
      expect(result[0].code).toBe('dashboard.read');
    });
  });

  // ══════════════════════════════════════════════════════════
  // LIST USERS
  // ══════════════════════════════════════════════════════════

  describe('listUsers', () => {
    it('returns non-deleted users with active roles', async () => {
      const user = mockUser({
        userRoles: [
          {
            role: { id: 'r1', code: 'DENTIST', isActive: true },
            expiresAt: null,
          },
        ],
      });
      mockTx.user.findMany.mockResolvedValue([user]);

      const result = await service.listUsers();
      expect(result).toHaveLength(1);
      expect(result[0].roles).toEqual(['DENTIST']);
    });

    it('excludes expired roles', async () => {
      const past = new Date(Date.now() - 1000);
      const user = mockUser({
        userRoles: [
          { role: { id: 'r1', code: 'DENTIST', isActive: true }, expiresAt: past },
        ],
      });
      mockTx.user.findMany.mockResolvedValue([user]);

      const result = await service.listUsers();
      expect(result[0].roles).toEqual([]);
    });

    it('excludes inactive roles', async () => {
      const user = mockUser({
        userRoles: [
          { role: { id: 'r1', code: 'DENTIST', isActive: false }, expiresAt: null },
        ],
      });
      mockTx.user.findMany.mockResolvedValue([user]);

      const result = await service.listUsers();
      expect(result[0].roles).toEqual([]);
    });

    it('excludes deleted users', async () => {
      mockTx.user.findMany.mockResolvedValue([]);
      const result = await service.listUsers();
      expect(result).toEqual([]);
    });
  });

  // ══════════════════════════════════════════════════════════
  // EFFECTIVE PERMISSIONS
  // ══════════════════════════════════════════════════════════

  describe('getEffectivePermissions', () => {
    it('returns roles, permissions and direct overrides', async () => {
      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read', 'appointment.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([
        {
          permission: { id: 'dp1', code: 'treatment.read', name: '', module: 'treatment', action: 'read', isActive: true },
          allowed: true,
          expiresAt: null,
          assignedAt: new Date(),
        },
      ]);

      const result = await service.getEffectivePermissions('user-1');

      expect(result.roles).toContain('DENTIST');
      expect(result.permissions).toContain('patient.read');
      expect(result.directPermissions).toHaveLength(1);
      expect(result.directPermissions[0].code).toBe('treatment.read');
    });
  });

  // ══════════════════════════════════════════════════════════
  // CREATE ROLE
  // ══════════════════════════════════════════════════════════

  describe('createRole', () => {
    it('creates role with normalized code', async () => {
      mockTx.role.findUnique.mockResolvedValue(null);
      mockTx.role.create.mockResolvedValue(mockRole({ code: 'MY_ROLE' }));

      const result = await service.createRole('actor-1', {
        code: '  my Role  ',
        name: 'My Role',
      });

      expect(result.code).toBe('MY_ROLE');
      expect(mockTx.role.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ code: 'MY_ROLE' }) }),
      );
      expect(mockTx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'ROLE_CREATED' }),
        }),
      );
    });

    it('throws BadRequestException if role already exists', async () => {
      mockTx.role.findUnique.mockResolvedValue(mockRole());

      await expect(
        service.createRole('actor-1', { code: 'EXISTING', name: 'Existing' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════
  // UPDATE ROLE
  // ══════════════════════════════════════════════════════════

  describe('updateRole', () => {
    it('updates role fields', async () => {
      mockTx.role.findUnique.mockResolvedValue(mockRole());
      mockTx.role.update.mockResolvedValue(mockRole({ name: 'Updated' }));
      mockTx.userRole.findMany.mockResolvedValue([{ userId: 'user-1' }]);

      const result = await service.updateRole('actor-1', 'role-1', { name: 'Updated' });

      expect(result.name).toBe('Updated');
      expect(mockTx.auditLog.create).toHaveBeenCalled();
      expect(mockAuthorizationService.revokeActiveSessions).toHaveBeenCalled();
    });

    it('throws NotFoundException for missing role', async () => {
      mockTx.role.findUnique.mockResolvedValue(null);

      await expect(
        service.updateRole('actor-1', 'missing-id', { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('deactivates role', async () => {
      mockTx.role.findUnique.mockResolvedValue(mockRole());
      mockTx.role.update.mockResolvedValue(mockRole({ isActive: false }));
      mockTx.userRole.findMany.mockResolvedValue([]);

      const result = await service.updateRole('actor-1', 'role-1', { isActive: false });

      expect(result.isActive).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════
  // ASSIGN PERMISSION TO ROLE
  // ══════════════════════════════════════════════════════════

  describe('assignPermissionToRole', () => {
    it('upserts role permission and revokes affected user sessions', async () => {
      const roleWithPerm = {
        ...mockRole(),
        rolePermissions: [{ permission: mockPermission() }],
      };
      mockTx.role.findUnique.mockResolvedValue(roleWithPerm);
      mockTx.permission.findUnique.mockResolvedValue(mockPermission());
      mockTx.userRole.findMany.mockResolvedValue([]);

      const result = await service.assignPermissionToRole('actor-1', {
        roleCode: 'TEST_ROLE',
        permissionCode: 'role.read',
      });

      expect(result.permissions).toHaveLength(1);
      expect(mockTx.rolePermission.upsert).toHaveBeenCalled();
      expect(mockTx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'ROLE_PERMISSION_ASSIGNED' }),
        }),
      );
    });

    it('throws NotFoundException for bad role code', async () => {
      mockTx.role.findUnique.mockResolvedValue(null);

      await expect(
        service.assignPermissionToRole('actor-1', { roleCode: 'BAD', permissionCode: 'x' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for bad permission code', async () => {
      mockTx.role.findUnique.mockResolvedValue(mockRole());
      mockTx.permission.findUnique.mockResolvedValue(null);

      await expect(
        service.assignPermissionToRole('actor-1', { roleCode: 'TEST_ROLE', permissionCode: 'bad' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ══════════════════════════════════════════════════════════
  // REMOVE PERMISSION FROM ROLE
  // ══════════════════════════════════════════════════════════

  describe('removePermissionFromRole', () => {
    it('removes permission from role and revokes sessions', async () => {
      mockTx.role.findUnique
        .mockResolvedValueOnce(mockRole())
        .mockResolvedValueOnce(mockRole());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'dashboard.read' }));
      mockTx.userRole.findMany.mockResolvedValue([]);

      mockTx.rolePermission.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.removePermissionFromRole('actor-1', {
        roleCode: 'TEST_ROLE',
        permissionCode: 'dashboard.read',
      });

      expect(result).toBeDefined();
      expect(mockTx.rolePermission.deleteMany).toHaveBeenCalled();
      expect(mockTx.auditLog.create).toHaveBeenCalled();
    });

    it('blocks removal of PBAC minimum permission when it is the last', async () => {
      mockTx.role.findUnique.mockResolvedValue(mockRole());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'role.read' }));

      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);
      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'admin-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });

      await expect(
        service.removePermissionFromRole('actor-1', {
          roleCode: 'TEST_ROLE',
          permissionCode: 'role.read',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows removal of non-PBAC-minimum permission without checking admins', async () => {
      mockTx.role.findUnique
        .mockResolvedValueOnce(mockRole())
        .mockResolvedValueOnce(mockRole());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'dashboard.read' }));
      mockTx.userRole.findMany.mockResolvedValue([]);

      mockTx.rolePermission.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.removePermissionFromRole('actor-1', {
        roleCode: 'TEST_ROLE',
        permissionCode: 'dashboard.read',
      });

      expect(result).toBeDefined();
      expect(mockTx.user.findMany).not.toHaveBeenCalled();
    });
  });

  // ══════════════════════════════════════════════════════════
  // ASSIGN ROLE TO USER
  // ══════════════════════════════════════════════════════════

  describe('assignRoleToUser', () => {
    it('assigns role and returns effective permissions', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue(mockRole());

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['TEST_ROLE'],
        permissions: ['role.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.assignRoleToUser('actor-1', {
        userId: 'user-1',
        roleCode: 'TEST_ROLE',
      });

      expect(result.roles).toContain('TEST_ROLE');
      expect(mockTx.userRole.upsert).toHaveBeenCalled();
      expect(mockTx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'USER_ROLE_ASSIGNED' }),
        }),
      );
      expect(mockAuthorizationService.revokeActiveSessions).toHaveBeenCalled();
    });

    it('blocks self-escalation when assigning role with new permissions to self', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue(mockRole({ id: 'role-1' }));

      mockTx.role.findUnique
        .mockResolvedValueOnce(mockRole({ id: 'role-1' }))
        .mockResolvedValueOnce({
          ...mockRole({ id: 'role-1' }),
          rolePermissions: [{ permission: mockPermission({ code: 'admin.secret' }) }],
        });

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      });

      await expect(
        service.assignRoleToUser('user-1', {
          userId: 'user-1',
          roleCode: 'TEST_ROLE',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows assigning role to self when actor already has all permissions', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue(mockRole({ id: 'role-1' }));

      mockTx.role.findUnique
        .mockResolvedValueOnce(mockRole({ id: 'role-1' }))
        .mockResolvedValueOnce({
          ...mockRole({ id: 'role-1' }),
          rolePermissions: [{ permission: mockPermission({ code: 'patient.read' }) }],
        });

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read', 'dashboard.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.assignRoleToUser('user-1', {
        userId: 'user-1',
        roleCode: 'TEST_ROLE',
      });

      expect(result).toBeDefined();
    });

    it('throws NotFoundException for missing user', async () => {
      mockTx.user.findUnique.mockResolvedValue(null);

      await expect(
        service.assignRoleToUser('actor-1', { userId: 'bad', roleCode: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ══════════════════════════════════════════════════════════
  // REMOVE ROLE FROM USER
  // ══════════════════════════════════════════════════════════

  describe('removeRoleFromUser', () => {
    it('removes role from user and returns updated permissions', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue({
        ...mockRole({ code: 'DENTIST' }),
        rolePermissions: [{ permission: mockPermission({ code: 'patient.read' }) }],
      });

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: [],
        permissions: [],
      });
      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.removeRoleFromUser('actor-1', {
        userId: 'user-1',
        roleCode: 'DENTIST',
      });

      expect(result).toBeDefined();
      expect(mockTx.userRole.deleteMany).toHaveBeenCalled();
      expect(mockTx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'USER_ROLE_REMOVED' }),
        }),
      );
    });

    it('blocks removal of last PBAC admin role', async () => {
      const adminRole = {
        ...mockRole({ code: 'ADMIN' }),
        rolePermissions: PBAC_ADMIN_MINIMUM_PERMISSIONS.map((code) => ({
          permission: mockPermission({ code }),
        })),
      };
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue(adminRole);

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });
      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);

      await expect(
        service.removeRoleFromUser('actor-1', {
          userId: 'user-1',
          roleCode: 'ADMIN',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows removal of non-PBAC-minimum role without checking admins', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.role.findUnique.mockResolvedValue({
        ...mockRole({ code: 'DENTIST' }),
        rolePermissions: [{ permission: mockPermission({ code: 'patient.read' }) }],
      });

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: [],
        permissions: [],
      });
      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.removeRoleFromUser('actor-1', {
        userId: 'user-1',
        roleCode: 'DENTIST',
      });

      expect(result).toBeDefined();
      expect(mockTx.user.findMany).not.toHaveBeenCalled();
    });
  });

  // ══════════════════════════════════════════════════════════
  // ASSIGN USER PERMISSION
  // ══════════════════════════════════════════════════════════

  describe('assignUserPermission', () => {
    it('grants direct permission and returns effective permissions', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'dashboard.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read', 'dashboard.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([
        {
          permission: mockPermission({ code: 'dashboard.read' }),
          allowed: true,
          expiresAt: null,
          assignedAt: new Date(),
        },
      ]);

      const result = await service.assignUserPermission('actor-1', {
        userId: 'user-1',
        permissionCode: 'dashboard.read',
        allowed: true,
      });

      expect(result.directPermissions[0].allowed).toBe(true);
      expect(mockTx.userPermission.upsert).toHaveBeenCalled();
    });

    it('blocks self-escalation when granting permission actor does not have', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'admin.secret' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      });

      await expect(
        service.assignUserPermission('user-1', {
          userId: 'user-1',
          permissionCode: 'admin.secret',
          allowed: true,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('blocks denying PBAC minimum from last admin', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'role.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });
      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);

      await expect(
        service.assignUserPermission('actor-1', {
          userId: 'user-1',
          permissionCode: 'role.read',
          allowed: false,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows denying non-PBAC-minimum permission', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'dashboard.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([
        {
          permission: mockPermission({ code: 'dashboard.read' }),
          allowed: false,
          expiresAt: null,
          assignedAt: new Date(),
        },
      ]);

      const result = await service.assignUserPermission('actor-1', {
        userId: 'user-1',
        permissionCode: 'dashboard.read',
        allowed: false,
      });

      expect(result.directPermissions[0].allowed).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════
  // REMOVE USER PERMISSION
  // ══════════════════════════════════════════════════════════

  describe('removeUserPermission', () => {
    it('removes direct permission and returns updated permissions', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'dashboard.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'test@dc.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      });
      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.removeUserPermission('actor-1', 'user-1', 'dashboard.read');

      expect(result).toBeDefined();
      expect(mockTx.userPermission.deleteMany).toHaveBeenCalled();
      expect(mockTx.auditLog.create).toHaveBeenCalled();
    });

    it('blocks removal of PBAC minimum permission from last admin', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'role.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });
      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);

      await expect(
        service.removeUserPermission('actor-1', 'user-1', 'role.read'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════
  // NORMALIZE ROLE CODE
  // ══════════════════════════════════════════════════════════

  describe('normalizeRoleCode', () => {
    it('normalizes role code to uppercase with underscores', async () => {
      mockTx.role.findUnique.mockResolvedValue(null);
      mockTx.role.create.mockResolvedValue(mockRole({ code: 'MY_CUSTOM_ROLE' }));

      const result = await service.createRole('actor-1', {
        code: '  my Custom Role  ',
        name: 'Custom',
      });

      expect(result.code).toBe('MY_CUSTOM_ROLE');
    });
  });

  // ══════════════════════════════════════════════════════════
  // LAST ADMIN PROTECTION
  // ══════════════════════════════════════════════════════════

  describe('last PBAC admin protection', () => {
    it('allows removal when multiple admins exist', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'role.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });
      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(2);

      mockTx.userPermission.findMany.mockResolvedValue([]);

      const result = await service.removeUserPermission('actor-1', 'user-1', 'role.read');

      expect(result).toBeDefined();
    });

    it('blocks when only one admin exists and PBAC minimum is affected', async () => {
      mockTx.user.findUnique.mockResolvedValue(mockUser());
      mockTx.permission.findUnique.mockResolvedValue(mockPermission({ code: 'user.read' }));

      mockAuthorizationService.getEffectiveAccess.mockResolvedValue({
        userId: 'user-1',
        email: 'admin@dc.com',
        isActive: true,
        roles: ['ADMIN'],
        permissions: [...PBAC_ADMIN_MINIMUM_PERMISSIONS],
      });
      mockAuthorizationService.countUsersWithAllPermissions.mockResolvedValue(1);

      await expect(
        service.removeUserPermission('actor-1', 'user-1', 'user.read'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
