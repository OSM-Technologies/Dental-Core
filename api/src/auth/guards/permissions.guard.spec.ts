import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { PermissionsGuard } from './permissions.guard';
import { AuthorizationService } from '../authorization.service';
import {
  REQUIRED_ANY_PERMISSIONS_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/required-permissions.decorator';

jest.mock('../../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

jest.mock('@nestjs/graphql', () => ({
  GqlExecutionContext: {
    create: jest.fn(),
  },
}));

const mockAuthorization = {
  getEffectiveAccess: jest.fn(),
};

function access(permissions: string[]) {
  return {
    userId: 'user-1',
    email: 'dentist@dentalcore.test',
    firstName: 'Ana',
    lastName: 'Martinez',
    isActive: true,
    roles: ['DENTIST'],
    permissions,
  };
}

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: Reflector;

  function mockContext(
    user: { sub: string; roles: string[]; permissions: string[] } | null,
  ): { context: ExecutionContext; req: { user: typeof user } } {
    const context = {
      getHandler: jest.fn().mockReturnValue('mockHandler'),
      getClass: jest.fn().mockReturnValue('mockClass'),
    } as unknown as ExecutionContext;
    const req = { user };
    (GqlExecutionContext.create as jest.Mock).mockReturnValue({
      getContext: () => ({ req }),
    });
    return { context, req };
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        Reflector,
        { provide: AuthorizationService, useValue: mockAuthorization },
      ],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  it('allows access when no permission metadata is set', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const { context } = mockContext(null);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(mockAuthorization.getEffectiveAccess).not.toHaveBeenCalled();
  });

  it('allows AND permissions when effective DB permissions include all required values', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRED_PERMISSIONS_KEY) {
        return ['patient.read', 'appointment.read'];
      }
      return undefined;
    });
    mockAuthorization.getEffectiveAccess.mockResolvedValue(
      access(['patient.read', 'appointment.read']),
    );
    const { context, req } = mockContext({
      sub: 'user-1',
      roles: [],
      permissions: [],
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.user?.permissions).toEqual(['patient.read', 'appointment.read']);
  });

  it('allows OR permissions when one effective DB permission matches', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRED_ANY_PERMISSIONS_KEY) {
        return ['role.read', 'permission.read'];
      }
      return undefined;
    });
    mockAuthorization.getEffectiveAccess.mockResolvedValue(
      access(['permission.read']),
    );
    const { context } = mockContext({
      sub: 'user-1',
      roles: [],
      permissions: [],
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('denies when effective DB permissions are missing even if JWT is stale', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRED_PERMISSIONS_KEY) return ['clinical_record.read'];
      return undefined;
    });
    mockAuthorization.getEffectiveAccess.mockResolvedValue(access([]));
    const { context } = mockContext({
      sub: 'user-1',
      roles: ['DENTIST'],
      permissions: ['clinical_record.read'],
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws when no user context exists but permissions are required', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRED_PERMISSIONS_KEY) return ['patient.read'];
      return undefined;
    });
    const { context } = mockContext(null);

    await expect(guard.canActivate(context)).rejects.toThrow(
      'No user context found',
    );
  });
});
