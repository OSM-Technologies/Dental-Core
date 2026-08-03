import { Test, TestingModule } from '@nestjs/testing';
import { AuthorizationService } from './authorization.service';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
  },
  session: {
    updateMany: jest.fn(),
  },
};

function permission(code: string, isActive = true) {
  return { code, isActive };
}

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'dentist@dentalcore.test',
    firstName: 'Ana',
    lastName: 'Martinez',
    status: 'ACTIVE',
    deletedAt: null,
    userRoles: [
      {
        expiresAt: null,
        role: {
          code: 'DENTIST',
          isActive: true,
          rolePermissions: [
            { permission: permission('patient.read') },
            { permission: permission('clinical_record.read') },
          ],
        },
      },
    ],
    directPermissions: [],
    staffMembers: [{ clinicId: 'clinic-1' }],
    ...overrides,
  };
}

describe('AuthorizationService', () => {
  let service: AuthorizationService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorizationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(AuthorizationService);
  });

  it('grants permissions from active, unexpired roles', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(user());

    const access = await service.getEffectiveAccess('user-1');

    expect(access.isActive).toBe(true);
    expect(access.roles).toEqual(['DENTIST']);
    expect(access.permissions).toEqual(
      expect.arrayContaining(['patient.read', 'clinical_record.read']),
    );
  });

  it('does not grant permissions from inactive roles', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(
      user({
        userRoles: [
          {
            expiresAt: null,
            role: {
              code: 'DENTIST',
              isActive: false,
              rolePermissions: [{ permission: permission('patient.read') }],
            },
          },
        ],
      }),
    );

    const access = await service.getEffectiveAccess('user-1');

    expect(access.roles).toEqual([]);
    expect(access.permissions).toEqual([]);
  });

  it('does not grant inactive permissions', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(
      user({
        userRoles: [
          {
            expiresAt: null,
            role: {
              code: 'DENTIST',
              isActive: true,
              rolePermissions: [
                { permission: permission('patient.read', false) },
              ],
            },
          },
        ],
      }),
    );

    const access = await service.getEffectiveAccess('user-1');

    expect(access.permissions).toEqual([]);
  });

  it('adds active direct allow permissions', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(
      user({
        userRoles: [],
        directPermissions: [
          {
            allowed: true,
            expiresAt: null,
            permission: permission('inventory.read'),
          },
        ],
      }),
    );

    const access = await service.getEffectiveAccess('user-1');

    expect(access.permissions).toEqual(['inventory.read']);
  });

  it('uses active direct deny permissions to revoke grants', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(
      user({
        directPermissions: [
          {
            allowed: false,
            expiresAt: null,
            permission: permission('clinical_record.read'),
          },
        ],
      }),
    );

    const access = await service.getEffectiveAccess('user-1');

    expect(access.permissions).toContain('patient.read');
    expect(access.permissions).not.toContain('clinical_record.read');
  });

  it('does not grant access to inactive users', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(
      user({ status: 'DISABLED' }),
    );

    const access = await service.getEffectiveAccess('user-1');

    expect(access.isActive).toBe(false);
    expect(access.roles).toEqual([]);
    expect(access.permissions).toEqual([]);
  });

  it('revokes all active sessions for a user', async () => {
    mockPrisma.session.updateMany.mockResolvedValue({ count: 2 });

    await service.revokeActiveSessions('user-1');

    expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: expect.any(Date) },
    });
  });

  it('counts users with all required permissions in a single query', async () => {
    mockPrisma.user.findMany.mockResolvedValue([
      user({
        id: 'admin-1',
        userRoles: [
          {
            expiresAt: null,
            role: {
              code: 'ADMIN',
              isActive: true,
              rolePermissions: [
                { permission: permission('role.read') },
                { permission: permission('permission.read') },
                { permission: permission('user.read') },
              ],
            },
          },
        ],
      }),
      user({ id: 'dentist-1' }),
      user({
        id: 'inactive-admin',
        status: 'DISABLED',
        userRoles: [
          {
            expiresAt: null,
            role: {
              code: 'ADMIN',
              isActive: true,
              rolePermissions: [
                { permission: permission('role.read') },
                { permission: permission('permission.read') },
                { permission: permission('user.read') },
              ],
            },
          },
        ],
      }),
    ]);

    const count = await service.countUsersWithAllPermissions([
      'role.read',
      'permission.read',
      'user.read',
    ]);

    expect(count).toBe(1);
    expect(mockPrisma.user.findMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'ACTIVE', deletedAt: null },
      }),
    );
  });

  it('returns 0 for empty required permission list', async () => {
    const count = await service.countUsersWithAllPermissions([]);
    expect(count).toBe(0);
    expect(mockPrisma.user.findMany).not.toHaveBeenCalled();
  });

  it('excludes users whose direct deny revokes a required permission', async () => {
    mockPrisma.user.findMany.mockResolvedValue([
      user({
        id: 'admin-1',
        userRoles: [
          {
            expiresAt: null,
            role: {
              code: 'ADMIN',
              isActive: true,
              rolePermissions: [
                { permission: permission('role.read') },
                { permission: permission('permission.read') },
                { permission: permission('user.read') },
              ],
            },
          },
        ],
        directPermissions: [
          {
            allowed: false,
            expiresAt: null,
            permission: permission('user.read'),
          },
        ],
      }),
    ]);

    const count = await service.countUsersWithAllPermissions([
      'role.read',
      'permission.read',
      'user.read',
    ]);

    expect(count).toBe(0);
  });
});
