import { Test, TestingModule } from '@nestjs/testing';
import { PbacResolver } from './pbac.resolver';
import { PbacService } from './pbac.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockService = {
  listRoles: jest.fn(),
  listPermissions: jest.fn(),
  listUsers: jest.fn(),
  getEffectivePermissions: jest.fn(),
  createRole: jest.fn(),
  updateRole: jest.fn(),
  assignPermissionToRole: jest.fn(),
  removePermissionFromRole: jest.fn(),
  assignRoleToUser: jest.fn(),
  removeRoleFromUser: jest.fn(),
  assignUserPermission: jest.fn(),
  removeUserPermission: jest.fn(),
};

const mockJwtUser = {
  sub: 'actor-1',
  email: 'admin@dc.com',
  roles: ['ADMIN'],
  permissions: ['*'],
};

describe('PbacResolver', () => {
  let resolver: PbacResolver;
  let service: typeof mockService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PbacResolver,
        { provide: PbacService, useValue: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<PbacResolver>(PbacResolver);
    service = module.get(PbacService);
  });

  describe('queries', () => {
    it('roles delegates to listRoles', async () => {
      const mockRoles = [{ id: 'r1', code: 'ADMIN', name: 'Admin', isSystem: true, isActive: true, permissions: [] }];
      mockService.listRoles.mockResolvedValue(mockRoles);

      const result = await resolver.roles();
      expect(result).toEqual(mockRoles);
      expect(mockService.listRoles).toHaveBeenCalled();
    });

    it('permissions delegates to listPermissions', async () => {
      const mockPerms = [{ id: 'p1', code: 'role.read', name: 'Read Roles', module: 'role', action: 'read', isActive: true }];
      mockService.listPermissions.mockResolvedValue(mockPerms);

      const result = await resolver.permissions();
      expect(result).toEqual(mockPerms);
      expect(mockService.listPermissions).toHaveBeenCalled();
    });

    it('accessUsers delegates to listUsers', async () => {
      const mockUsers = [{ id: 'u1', email: 'a@b.com', firstName: 'A', lastName: 'B', status: 'ACTIVE', roles: ['DENTIST'] }];
      mockService.listUsers.mockResolvedValue(mockUsers);

      const result = await resolver.accessUsers();
      expect(result).toEqual(mockUsers);
      expect(mockService.listUsers).toHaveBeenCalled();
    });

    it('effectivePermissions delegates to getEffectivePermissions', async () => {
      const mockEffective = {
        userId: 'user-1',
        email: 'a@b.com',
        isActive: true,
        roles: ['DENTIST'],
        permissions: ['patient.read'],
        directPermissions: [],
      };
      mockService.getEffectivePermissions.mockResolvedValue(mockEffective);

      const result = await resolver.effectivePermissions('user-1');
      expect(result).toEqual(mockEffective);
      expect(mockService.getEffectivePermissions).toHaveBeenCalledWith('user-1');
    });
  });

  describe('mutations', () => {
    it('createRole passes actorId from JWT', async () => {
      const input = { code: 'TEST', name: 'Test Role' };
      const role = { id: 'r1', code: 'TEST', name: 'Test Role', isSystem: false, isActive: true, permissions: [] };
      mockService.createRole.mockResolvedValue(role);

      const result = await resolver.createRole(input, mockJwtUser);
      expect(result).toEqual(role);
      expect(mockService.createRole).toHaveBeenCalledWith('actor-1', input);
    });

    it('updateRole passes actorId and args', async () => {
      const input = { name: 'Updated' };
      const role = { id: 'r1', code: 'TEST', name: 'Updated', isSystem: false, isActive: true, permissions: [] };
      mockService.updateRole.mockResolvedValue(role);

      const result = await resolver.updateRole('role-1', input, mockJwtUser);
      expect(result).toEqual(role);
      expect(mockService.updateRole).toHaveBeenCalledWith('actor-1', 'role-1', input);
    });

    it('assignPermissionToRole delegates', async () => {
      const input = { roleCode: 'ADMIN', permissionCode: 'dashboard.read' };
      const role = { id: 'r1', code: 'ADMIN', name: 'Admin', isSystem: true, isActive: true, permissions: [] };
      mockService.assignPermissionToRole.mockResolvedValue(role);

      const result = await resolver.assignPermissionToRole(input, mockJwtUser);
      expect(result).toEqual(role);
      expect(mockService.assignPermissionToRole).toHaveBeenCalledWith('actor-1', input);
    });

    it('removePermissionFromRole delegates', async () => {
      const input = { roleCode: 'ADMIN', permissionCode: 'dashboard.read' };
      const role = { id: 'r1', code: 'ADMIN', name: 'Admin', isSystem: true, isActive: true, permissions: [] };
      mockService.removePermissionFromRole.mockResolvedValue(role);

      const result = await resolver.removePermissionFromRole(input, mockJwtUser);
      expect(result).toEqual(role);
      expect(mockService.removePermissionFromRole).toHaveBeenCalledWith('actor-1', input);
    });

    it('assignRoleToUser delegates', async () => {
      const input = { userId: 'user-1', roleCode: 'DENTIST' };
      const effective = { userId: 'user-1', email: 'a@b.com', isActive: true, roles: ['DENTIST'], permissions: [], directPermissions: [] };
      mockService.assignRoleToUser.mockResolvedValue(effective);

      const result = await resolver.assignRoleToUser(input, mockJwtUser);
      expect(result).toEqual(effective);
      expect(mockService.assignRoleToUser).toHaveBeenCalledWith('actor-1', input);
    });

    it('removeRoleFromUser delegates', async () => {
      const input = { userId: 'user-1', roleCode: 'DENTIST' };
      const effective = { userId: 'user-1', email: 'a@b.com', isActive: true, roles: [], permissions: [], directPermissions: [] };
      mockService.removeRoleFromUser.mockResolvedValue(effective);

      const result = await resolver.removeRoleFromUser(input, mockJwtUser);
      expect(result).toEqual(effective);
      expect(mockService.removeRoleFromUser).toHaveBeenCalledWith('actor-1', input);
    });

    it('assignUserPermission delegates', async () => {
      const input = { userId: 'user-1', permissionCode: 'dashboard.read', allowed: true };
      const effective = { userId: 'user-1', email: 'a@b.com', isActive: true, roles: [], permissions: ['dashboard.read'], directPermissions: [{ code: 'dashboard.read', allowed: true }] };
      mockService.assignUserPermission.mockResolvedValue(effective);

      const result = await resolver.assignUserPermission(input, mockJwtUser);
      expect(result).toEqual(effective);
      expect(mockService.assignUserPermission).toHaveBeenCalledWith('actor-1', input);
    });

    it('removeUserPermission delegates with separate args', async () => {
      const effective = { userId: 'user-1', email: 'a@b.com', isActive: true, roles: [], permissions: [], directPermissions: [] };
      mockService.removeUserPermission.mockResolvedValue(effective);

      const result = await resolver.removeUserPermission('user-1', 'dashboard.read', mockJwtUser);
      expect(result).toEqual(effective);
      expect(mockService.removeUserPermission).toHaveBeenCalledWith('actor-1', 'user-1', 'dashboard.read');
    });

    it('propagates errors from service', async () => {
      mockService.createRole.mockRejectedValue(new Error('Service error'));
      await expect(
        resolver.createRole({ code: 'X', name: 'X' }, mockJwtUser),
      ).rejects.toThrow('Service error');
    });
  });
});
