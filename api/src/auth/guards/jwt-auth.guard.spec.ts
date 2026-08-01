import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ConfigService } from '../../config/config.service';

jest.mock('@nestjs/graphql', () => ({
  GqlExecutionContext: {
    create: jest.fn(),
  },
}));

const mockConfigService = {
  get: jest.fn((key: string) => {
    if (key === 'jwt') return { accessSecret: 'test-secret' };
    return {};
  }),
};

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: { verifyAsync: jest.Mock };

  beforeEach(async () => {
    jwtService = { verifyAsync: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    guard = module.get<JwtAuthGuard>(JwtAuthGuard);
  });

  function mockContext(authorization?: string): ExecutionContext {
    const req = {
      user: undefined,
      headers: authorization ? { authorization } : {},
    };
    (GqlExecutionContext.create as jest.Mock).mockReturnValue({
      getContext: () => ({ req }),
    });
    return {} as ExecutionContext;
  }

  it('allows valid Bearer token', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'a@b.com',
      roles: [],
      permissions: [],
    });

    const ctx = mockContext('Bearer valid.token.here');
    const result = await guard.canActivate(ctx);

    expect(result).toBe(true);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid.token.here', {
      secret: 'test-secret',
    });
  });

  it('throws when no Authorization header', async () => {
    const ctx = mockContext(undefined);
    await expect(guard.canActivate(ctx)).rejects.toThrow('No token provided');
  });

  it('throws when Authorization header is not Bearer', async () => {
    const ctx = mockContext('Basic YWxhZGRpbjpvcGVuIHNlc2FtZQ==');
    await expect(guard.canActivate(ctx)).rejects.toThrow('No token provided');
  });

  it('throws when JWT verification fails', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('expired'));
    const ctx = mockContext('Bearer expired.token');

    await expect(guard.canActivate(ctx)).rejects.toThrow(
      'Invalid or expired token',
    );
  });

  it('attaches user payload to request on success', async () => {
    const payload = {
      sub: 'u1',
      email: 'x@y.com',
      roles: ['ADMIN'],
      permissions: ['*'],
    };
    jwtService.verifyAsync.mockResolvedValue(payload);

    const req = {
      user: undefined,
      headers: { authorization: 'Bearer token' },
    };
    (GqlExecutionContext.create as jest.Mock).mockReturnValue({
      getContext: () => ({ req }),
    });

    await guard.canActivate({} as ExecutionContext);

    expect(req.user).toEqual(payload);
  });
});
