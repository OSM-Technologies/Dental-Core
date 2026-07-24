import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { PermissionsGuard } from './permissions.guard';
import { REQUIRED_PERMISSIONS_KEY } from '../decorators/required-permissions.decorator';

jest.mock('@nestjs/graphql', () => ({
  GqlExecutionContext: {
    create: jest.fn(),
  },
}));

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: Reflector;

  function mockContext(
    user: { roles: string[]; permissions: string[] } | null,
  ): ExecutionContext {
    const ctx = {
      getHandler: jest.fn().mockReturnValue('mockHandler'),
      getClass: jest.fn(),
    } as unknown as ExecutionContext;
    (GqlExecutionContext.create as jest.Mock).mockReturnValue({
      getContext: () => ({ req: { user } }),
    });
    return ctx;
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PermissionsGuard, Reflector],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  describe('no required permissions', () => {
    it('allows access when no metadata is set', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(undefined);
      const ctx = mockContext(null);
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('allows access when empty array is set', () => {
      jest.spyOn(reflector, 'get').mockReturnValue([]);
      const ctx = mockContext(null);
      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  describe('with required permissions', () => {
    it('allows when user has the required permission', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['patient.read']);
      const ctx = mockContext({
        roles: ['DENTIST'],
        permissions: ['patient.read', 'appointment.read'],
      });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('allows when user has all required permissions', () => {
      jest
        .spyOn(reflector, 'get')
        .mockReturnValue(['patient.read', 'appointment.read']);
      const ctx = mockContext({
        roles: ['DENTIST'],
        permissions: [
          'patient.read',
          'appointment.read',
          'clinical_record.read',
        ],
      });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('allows wildcard (*) user to access anything', () => {
      jest
        .spyOn(reflector, 'get')
        .mockReturnValue(['clinic.write', 'staff.write']);
      const ctx = mockContext({
        roles: ['ADMIN'],
        permissions: ['*'],
      });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('denies when user is missing one required permission', () => {
      jest
        .spyOn(reflector, 'get')
        .mockReturnValue(['patient.read', 'treatment.write']);
      const ctx = mockContext({
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(ctx)).toThrow(
        'Missing required permissions: patient.read, treatment.write',
      );
    });

    it('denies when user has no matching permissions', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['clinic.write']);
      const ctx = mockContext({
        roles: ['DENTIST'],
        permissions: ['patient.read', 'appointment.read'],
      });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('denies when user has empty permissions', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['clinic.write']);
      const ctx = mockContext({
        roles: [],
        permissions: [],
      });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('throws when no user context exists but permissions are required', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(['patient.read']);
      const ctx = mockContext(null);

      expect(() => guard.canActivate(ctx)).toThrow('No user context found');
    });
  });

  describe('metadata retrieval', () => {
    it('uses context.getHandler() to retrieve permissions', () => {
      const getSpy = jest
        .spyOn(reflector, 'get')
        .mockReturnValue(['test.perm']);
      const ctx = mockContext({ roles: [], permissions: ['test.perm'] });

      guard.canActivate(ctx);

      expect(getSpy).toHaveBeenCalledWith(
        REQUIRED_PERMISSIONS_KEY,
        ctx.getHandler(),
      );
    });
  });
});
