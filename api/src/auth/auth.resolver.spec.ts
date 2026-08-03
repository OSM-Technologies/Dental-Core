import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ConfigService } from '../config/config.service';
import { LoginInput, RefreshInput } from './dto/auth.input';
import { AuthPayload, UserPayload } from './dto/auth.payload';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockAuthService = {
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  getCurrentUser: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string) => {
    const configs: Record<string, unknown> = {
      jwt: {
        accessSecret: 'test-access-secret',
        refreshSecret: 'test-refresh-secret',
        accessExpires: '15m',
        refreshExpires: '7d',
      },
      app: {
        nodeEnv: 'test',
        port: 3000,
        corsOrigin: 'http://localhost:5173',
      },
    };
    return configs[key];
  }),
};

function mockResponse(): Response {
  const headers: Record<string, string | string[]> = {};
  const res = {
    setHeader: jest.fn((name: string, value: string | string[]) => {
      headers[name] = value;
    }),
    getHeader: jest.fn((name: string) => headers[name]),
  } as unknown as Response;
  return res;
}

function mockContext(cookieHeader?: string): {
  req: Request;
  res: Response;
} {
  return {
    req: {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
    } as unknown as Request,
    res: mockResponse(),
  };
}

describe('AuthResolver', () => {
  let resolver: AuthResolver;
  let service: typeof mockAuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthResolver,
        { provide: AuthService, useValue: mockAuthService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn().mockReturnValue(true) })
      .compile();

    resolver = module.get<AuthResolver>(AuthResolver);
    service = module.get(AuthService);
  });

  const mockPayload: AuthPayload = {
    accessToken: 'access-token-abc',
    refreshToken: 'refresh-token-xyz',
    user: {
      id: 'user-1',
      email: 'dentist@dentalcore.com',
      firstName: 'Carlos',
      lastName: 'Orozco',
      roles: ['DENTIST'],
      permissions: ['patient.read', 'appointment.read'],
    },
  };

  describe('login', () => {
    it('returns AuthPayload and sets refresh token cookie on valid credentials', async () => {
      const input: LoginInput = {
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      };
      service.login.mockResolvedValue(mockPayload);
      const ctx = mockContext();

      const result = await resolver.login(input, ctx);

      expect(result.accessToken).toBe('access-token-abc');
      expect(result.refreshToken).toBe('refresh-token-xyz');
      expect(result.user.email).toBe('dentist@dentalcore.com');
      expect(service.login).toHaveBeenCalledWith(input);
      expect(ctx.res.setHeader).toHaveBeenCalledWith(
        'Set-Cookie',
        expect.arrayContaining([
          expect.stringContaining('refresh_token=refresh-token-xyz'),
          expect.stringContaining('HttpOnly'),
          expect.stringContaining('SameSite=Strict'),
        ]),
      );
    });

    it('uses secure cookies in production', async () => {
      const prodConfigService = {
        get: jest.fn((key: string) => {
          const configs: Record<string, unknown> = {
            jwt: {
              accessSecret: 'a',
              refreshSecret: 'b',
              accessExpires: '15m',
              refreshExpires: '7d',
            },
            app: {
              nodeEnv: 'production',
              port: 3000,
              corsOrigin: 'https://app.example.com',
            },
          };
          return configs[key];
        }),
      };
      const prodModule: TestingModule = await Test.createTestingModule({
        providers: [
          AuthResolver,
          { provide: AuthService, useValue: mockAuthService },
          { provide: ConfigService, useValue: prodConfigService },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({ canActivate: jest.fn().mockReturnValue(true) })
        .compile();
      const prodResolver = prodModule.get<AuthResolver>(AuthResolver);

      service.login.mockResolvedValue(mockPayload);
      const ctx = mockContext();
      await prodResolver.login(
        { email: 'dentist@dentalcore.com', password: 'Password123!' },
        ctx,
      );

      expect(ctx.res.setHeader).toHaveBeenCalledWith(
        'Set-Cookie',
        expect.arrayContaining([expect.stringContaining('Secure')]),
      );
    });

    it('propagates UnauthorizedException from service', async () => {
      service.login.mockRejectedValue(new Error('Invalid credentials'));

      await expect(
        resolver.login({ email: 'bad@email.com', password: 'wrong' }, mockContext()),
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('refresh', () => {
    it('uses the cookie token when the body does not provide one', async () => {
      const input: RefreshInput = {};
      service.refresh.mockResolvedValue(mockPayload);
      const ctx = mockContext('refresh_token=cookie-token; other=x');

      const result = await resolver.refresh(input, ctx);

      expect(service.refresh).toHaveBeenCalledWith({ refreshToken: 'cookie-token' });
      expect(result.accessToken).toBe('access-token-abc');
      expect(ctx.res.setHeader).toHaveBeenCalledWith(
        'Set-Cookie',
        expect.arrayContaining([
          expect.stringContaining('refresh_token=refresh-token-xyz'),
          expect.stringContaining('HttpOnly'),
        ]),
      );
    });

    it('falls back to the body token when the cookie is absent', async () => {
      const input: RefreshInput = { refreshToken: 'body-token' };
      service.refresh.mockResolvedValue(mockPayload);

      await resolver.refresh(input, mockContext());

      expect(service.refresh).toHaveBeenCalledWith({ refreshToken: 'body-token' });
    });

    it('propagates error for invalid refresh token', async () => {
      service.refresh.mockRejectedValue(new Error('Invalid refresh token'));

      await expect(
        resolver.refresh({ refreshToken: 'bad-token' }, mockContext()),
      ).rejects.toThrow('Invalid refresh token');
    });
  });

  describe('logout', () => {
    it('returns success and clears the refresh cookie', async () => {
      const user = {
        sub: 'user-1',
        email: 'a@b.com',
        roles: [],
        permissions: [],
      };
      service.logout.mockResolvedValue(true);
      const ctx = mockContext();

      const result = await resolver.logout(user, ctx);

      expect(result.success).toBe(true);
      expect(service.logout).toHaveBeenCalledWith('user-1');
      expect(ctx.res.setHeader).toHaveBeenCalledWith(
        'Set-Cookie',
        expect.arrayContaining([
          expect.stringContaining('refresh_token='),
          expect.stringContaining('Max-Age=0'),
        ]),
      );
    });

    it('propagates error from service', async () => {
      const user = {
        sub: 'user-1',
        email: 'a@b.com',
        roles: [],
        permissions: [],
      };
      service.logout.mockRejectedValue(new Error('Logout failed'));

      await expect(resolver.logout(user, mockContext())).rejects.toThrow(
        'Logout failed',
      );
    });
  });

  describe('me', () => {
    it('returns user payload from the auth service', async () => {
      const user = {
        sub: 'user-1',
        email: 'dentist@dentalcore.com',
        roles: ['DENTIST'],
        permissions: ['patient.read'],
      };
      service.getCurrentUser.mockResolvedValue(mockPayload.user);

      const result = await resolver.me(user);

      expect(result.id).toBe('user-1');
      expect(result.email).toBe('dentist@dentalcore.com');
      expect(result.roles).toContain('DENTIST');
      expect(result.permissions).toContain('patient.read');
      expect(service.getCurrentUser).toHaveBeenCalledWith('user-1');
    });

    it('propagates service errors', async () => {
      const user = {
        sub: 'user-2',
        email: 'empty@dc.com',
        roles: [],
        permissions: [],
      };
      service.getCurrentUser.mockRejectedValue(new Error('Invalid credentials'));

      await expect(resolver.me(user)).rejects.toThrow('Invalid credentials');
    });
  });
});
