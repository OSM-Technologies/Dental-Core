import { Test, TestingModule } from '@nestjs/testing';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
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

describe('AuthResolver', () => {
  let resolver: AuthResolver;
  let service: typeof mockAuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthResolver,
        { provide: AuthService, useValue: mockAuthService },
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
    it('returns AuthPayload on valid credentials', async () => {
      const input: LoginInput = {
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      };
      service.login.mockResolvedValue(mockPayload);

      const result = await resolver.login(input);

      expect(result.accessToken).toBe('access-token-abc');
      expect(result.refreshToken).toBe('refresh-token-xyz');
      expect(result.user.email).toBe('dentist@dentalcore.com');
      expect(service.login).toHaveBeenCalledWith(input);
    });

    it('propagates UnauthorizedException from service', async () => {
      service.login.mockRejectedValue(new Error('Invalid credentials'));

      await expect(
        resolver.login({ email: 'bad@email.com', password: 'wrong' }),
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('refresh', () => {
    it('returns new tokens for valid refresh token', async () => {
      const input: RefreshInput = { refreshToken: 'old-refresh' };
      service.refresh.mockResolvedValue(mockPayload);

      const result = await resolver.refresh(input);

      expect(result.accessToken).toBe('access-token-abc');
      expect(service.refresh).toHaveBeenCalledWith(input);
    });

    it('propagates error for invalid refresh token', async () => {
      service.refresh.mockRejectedValue(new Error('Invalid refresh token'));

      await expect(
        resolver.refresh({ refreshToken: 'bad-token' }),
      ).rejects.toThrow('Invalid refresh token');
    });
  });

  describe('logout', () => {
    it('returns success on logout', async () => {
      const user = {
        sub: 'user-1',
        email: 'a@b.com',
        roles: [],
        permissions: [],
      };
      service.logout.mockResolvedValue(true);

      const result = await resolver.logout(user);

      expect(result.success).toBe(true);
      expect(service.logout).toHaveBeenCalledWith('user-1');
    });

    it('propagates error from service', async () => {
      const user = {
        sub: 'user-1',
        email: 'a@b.com',
        roles: [],
        permissions: [],
      };
      service.logout.mockRejectedValue(new Error('Logout failed'));

      await expect(resolver.logout(user)).rejects.toThrow('Logout failed');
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
