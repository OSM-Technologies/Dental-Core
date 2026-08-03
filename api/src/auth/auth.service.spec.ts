import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { AuthorizationService } from './authorization.service';
import { ConfigService } from '../config/config.service';

// ─── Mocks ───

// Mock PrismaService before any imports resolve the generated client
jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

import { PrismaService } from '../infrastructure/database/prisma/prisma.service';

// ─── Mocks ───

const mockPrisma = {
  $transaction: jest.fn(async (callback: (tx: any) => unknown) =>
    callback(mockPrisma),
  ),
  user: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  credential: {
    upsert: jest.fn(),
  },
  session: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
};

const mockJwt = {
  signAsync: jest.fn(),
  verifyAsync: jest.fn(),
};

const mockAuthorization = {
  getEffectiveAccess: jest.fn(),
  revokeActiveSessions: jest.fn(),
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
      security: {
        maxLoginAttempts: 5,
        lockoutDurationMinutes: 15,
      },
    };
    return configs[key];
  }),
};

async function createService(configOverrides?: {
  refreshExpires?: string;
}): Promise<{
  service: AuthService;
  prisma: typeof mockPrisma;
  jwt: typeof mockJwt;
  authorization: typeof mockAuthorization;
}> {
  jest.clearAllMocks();

  const configGet = jest.fn((key: string) => {
    const base = mockConfigService.get(key) as Record<string, unknown>;
    if (key === 'jwt' && configOverrides?.refreshExpires) {
      return { ...base, refreshExpires: configOverrides.refreshExpires };
    }
    return base;
  });

  const module: TestingModule = await Test.createTestingModule({
    providers: [
      AuthService,
      { provide: PrismaService, useValue: mockPrisma },
      { provide: JwtService, useValue: mockJwt },
      { provide: ConfigService, useValue: { get: configGet } },
      { provide: AuthorizationService, useValue: mockAuthorization },
    ],
  }).compile();

  mockPrisma.session.create.mockResolvedValue({ id: 'session-new' });
  mockPrisma.session.update.mockResolvedValue({});
  mockAuthorization.getEffectiveAccess.mockResolvedValue(mockAccess());
  mockAuthorization.revokeActiveSessions.mockResolvedValue(undefined);

  return {
    service: module.get<AuthService>(AuthService),
    prisma: module.get(PrismaService),
    jwt: module.get(JwtService),
    authorization: module.get(AuthorizationService),
  };
}

// ─── Helpers ───

function mockUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'dentist@dentalcore.com',
    firstName: 'Carlos',
    lastName: 'Orozco',
    status: 'ACTIVE',
    lockedUntil: null,
    failedLoginCount: 0,
    credential: {
      passwordHash: bcrypt.hashSync('Password123!', 4),
    },
    userRoles: [
      {
        role: {
          code: 'DENTIST',
          isActive: true,
          rolePermissions: [
            { permission: { code: 'patient.read' } },
            { permission: { code: 'appointment.read' } },
            { permission: { code: 'clinical_record.read' } },
            { permission: { code: 'clinical_record.create' } },
          ],
        },
      },
    ],
    directPermissions: [],
    ...overrides,
  };
}

function mockAccess(overrides: Record<string, unknown> = {}) {
  return {
    userId: 'user-1',
    email: 'dentist@dentalcore.com',
    firstName: 'Carlos',
    lastName: 'Orozco',
    isActive: true,
    roles: ['DENTIST'],
    permissions: [
      'patient.read',
      'appointment.read',
      'clinical_record.read',
      'clinical_record.create',
    ],
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let prisma: typeof mockPrisma;
  let jwt: typeof mockJwt;
  let authorization: typeof mockAuthorization;

  beforeEach(async () => {
    const result = await createService();
    service = result.service;
    prisma = result.prisma;
    jwt = result.jwt;
    authorization = result.authorization;
    prisma.session.create.mockResolvedValue({ id: 'session-new' });
    prisma.session.update.mockResolvedValue({});
    authorization.getEffectiveAccess.mockResolvedValue(mockAccess());
    authorization.revokeActiveSessions.mockResolvedValue(undefined);
  });

  // ══════════════════════════════════════════════════════════
  // LOGIN
  // ══════════════════════════════════════════════════════════

  describe('login', () => {
    it('returns tokens + user on valid credentials', async () => {
      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.signAsync
        .mockResolvedValueOnce('ACCESS_TOKEN')
        .mockResolvedValueOnce('REFRESH_TOKEN');

      const result = await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('ACCESS_TOKEN');
      expect(result.refreshToken).toBe('REFRESH_TOKEN');
      expect(result.user.email).toBe('dentist@dentalcore.com');
      expect(result.user.roles).toContain('DENTIST');
      expect(result.user.permissions).toContain('patient.read');
      expect(jwt.signAsync).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          sub: 'user-1',
          email: 'dentist@dentalcore.com',
          roles: expect.arrayContaining(['DENTIST']),
          permissions: expect.arrayContaining(['patient.read']),
        }),
        expect.objectContaining({ secret: 'test-access-secret' }),
      );
      expect(jwt.signAsync).toHaveBeenNthCalledWith(
        2,
        { sub: 'user-1', type: 'refresh', sessionId: 'session-new' },
        expect.objectContaining({ secret: 'test-refresh-secret' }),
      );
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            lastLoginAt: expect.any(Date),
            failedLoginCount: 0,
            lockedUntil: null,
          }),
        }),
      );
    });

    it('throws "Invalid credentials" for unknown email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'no@exist.com', password: 'x' }),
      ).rejects.toThrow('Invalid credentials');
    });

    it('throws "Invalid credentials" when user has no credential', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        status: 'ACTIVE',
        credential: null,
      });

      await expect(
        service.login({ email: 'x@x.com', password: 'x' }),
      ).rejects.toThrow('Invalid credentials');
    });

    it('throws "Invalid credentials" for wrong password', async () => {
      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'dentist@dentalcore.com',
          password: 'WrongPass1',
        }),
      ).rejects.toThrow('Invalid credentials');

      // Verify failedLoginCount incremented
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ failedLoginCount: { increment: 1 } }),
        }),
      );
    });

    it('throws "Invalid credentials" for locked account (unified message)', async () => {
      const user = mockUser({
        lockedUntil: new Date(Date.now() + 10 * 60 * 1000), // 10 min in future
        failedLoginCount: 5,
      });
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'dentist@dentalcore.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow('Invalid credentials');
    });

    it('throws "Invalid credentials" for DISABLED user (unified message — no enumeration)', async () => {
      const user = mockUser({ status: 'DISABLED' });
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'dentist@dentalcore.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow('Invalid credentials');
    });

    it('throws "Invalid credentials" for SUSPENDED user', async () => {
      const user = mockUser({ status: 'SUSPENDED' });
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'dentist@dentalcore.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow('Invalid credentials');
    });

    it('locks account after 5 consecutive failures', async () => {
      const user = mockUser({ failedLoginCount: 4 }); // 5th attempt will lock
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'dentist@dentalcore.com',
          password: 'WrongPass1',
        }),
      ).rejects.toThrow('Invalid credentials');

      // Verify lockedUntil was set
      const updateCall = prisma.user.update.mock.calls[0][0];
      expect(updateCall.data.lockedUntil).toBeDefined();
    });
  });

  // ══════════════════════════════════════════════════════════
  // REFRESH
  // ══════════════════════════════════════════════════════════

  describe('refresh', () => {
    it('issues new tokens for valid refresh token', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: await bcrypt.hash('OLD_REFRESH', 4),
      });
      prisma.user.findUnique.mockResolvedValue(mockUser());
      jwt.signAsync
        .mockResolvedValueOnce('NEW_ACCESS')
        .mockResolvedValueOnce('NEW_REFRESH');

      const result = await service.refresh({ refreshToken: 'OLD_REFRESH' });

      expect(result.accessToken).toBe('NEW_ACCESS');
      expect(result.refreshToken).toBe('NEW_REFRESH');
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.session.findUnique).toHaveBeenCalledWith({
        where: { id: 'sess-1' },
      });
      expect(prisma.session.findFirst).not.toHaveBeenCalled();
      // Old session should be revoked
      expect(prisma.session.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sess-1' },
          data: expect.objectContaining({
            status: 'REVOKED',
            lastUsedAt: expect.any(Date),
          }),
        }),
      );
      expect(jwt.signAsync).toHaveBeenNthCalledWith(
        2,
        { sub: 'user-1', type: 'refresh', sessionId: 'session-new' },
        expect.objectContaining({ secret: 'test-refresh-secret' }),
      );
    });

    it('throws for expired session', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() - 1000), // expired
        refreshTokenHash: 'hash',
      });

      await expect(
        service.refresh({ refreshToken: 'OLD_REFRESH' }),
      ).rejects.toThrow('Session expired');

      // Session should be marked EXPIRED
      expect(prisma.session.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sess-1' },
          data: { status: 'EXPIRED' },
        }),
      );
    });

    it('throws for revoked session', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'REVOKED',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: 'hash',
      });

      await expect(service.refresh({ refreshToken: 'ANY' })).rejects.toThrow(
        'Session revoked',
      );
      expect(prisma.session.update).not.toHaveBeenCalled();
    });

    it('revokes session on token mismatch (theft detection)', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: await bcrypt.hash('REAL_TOKEN', 4),
      });

      await expect(
        service.refresh({ refreshToken: 'STOLEN_TOKEN' }),
      ).rejects.toThrow('Token mismatch');
      expect(prisma.session.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'sess-1' },
          data: expect.objectContaining({ status: 'REVOKED' }),
        }),
      );
    });

    it('throws for inactive user on refresh', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: await bcrypt.hash('TOKEN', 4),
      });
      authorization.getEffectiveAccess.mockResolvedValue(
        mockAccess({ isActive: false, roles: [], permissions: [] }),
      );

      await expect(service.refresh({ refreshToken: 'TOKEN' })).rejects.toThrow(
        'Invalid credentials',
      );
      expect(prisma.session.create).not.toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ userId: 'user-1' }),
          }),
      );
    });

    it('throws when refresh token type is not refresh', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'access',
        sessionId: 'sess-1',
      });

      await expect(service.refresh({ refreshToken: 'TOKEN' })).rejects.toThrow(
        'Invalid token type',
      );
      expect(prisma.session.findUnique).not.toHaveBeenCalled();
    });

    it('throws when refresh token has no sessionId', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'user-1', type: 'refresh' });

      await expect(service.refresh({ refreshToken: 'TOKEN' })).rejects.toThrow(
        'Invalid refresh token',
      );
      expect(prisma.session.findUnique).not.toHaveBeenCalled();
    });

    it('does not revoke a different session when an old refresh token is reused', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'old-session',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'old-session',
        userId: 'user-1',
        status: 'REVOKED',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: await bcrypt.hash('OLD_REFRESH', 4),
      });

      await expect(
        service.refresh({ refreshToken: 'OLD_REFRESH' }),
      ).rejects.toThrow('Session revoked');

      expect(prisma.session.findUnique).toHaveBeenCalledWith({
        where: { id: 'old-session' },
      });
      expect(prisma.session.update).not.toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'new-session' } }),
      );
    });

    it('does not leave old session revoked when creating a new session fails transactionally', async () => {
      jwt.verifyAsync.mockResolvedValue({
        sub: 'user-1',
        type: 'refresh',
        sessionId: 'sess-1',
      });
      prisma.session.findUnique.mockResolvedValue({
        id: 'sess-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 86400000),
        refreshTokenHash: await bcrypt.hash('TOKEN', 4),
      });
      prisma.session.create.mockRejectedValueOnce(new Error('create failed'));

      await expect(service.refresh({ refreshToken: 'TOKEN' })).rejects.toThrow(
        'create failed',
      );

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  // ══════════════════════════════════════════════════════════
  // LOGOUT
  // ══════════════════════════════════════════════════════════

  describe('logout', () => {
    it('revokes all active sessions', async () => {
      const result = await service.logout('user-1');

      expect(result).toBe(true);
      expect(authorization.revokeActiveSessions).toHaveBeenCalledWith('user-1');
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', action: 'LOGOUT' },
      });
    });
  });

  // ══════════════════════════════════════════════════════════
  // CHANGE PASSWORD
  // ══════════════════════════════════════════════════════════

  describe('changeMyPassword', () => {
    const NEW_PASSWORD = 'NewPass123!';

    beforeEach(() => {
      prisma.credential.upsert.mockResolvedValue({});
      prisma.session.updateMany.mockResolvedValue({});
      prisma.auditLog.create.mockResolvedValue({});
    });

    it('changes the password when the current password is valid', async () => {
      prisma.user.findUnique.mockResolvedValue(
        mockUser({ credential: { passwordHash: bcrypt.hashSync('Current123!', 4) } }),
      );

      const result = await service.changeMyPassword('user-1', 'Current123!', NEW_PASSWORD);

      expect(result).toBe(true);
      expect(prisma.credential.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            passwordHash: expect.any(String),
            mustChangePassword: false,
          }),
        }),
      );
      expect(prisma.session.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1', status: 'ACTIVE' },
        }),
      );
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', action: 'PASSWORD_CHANGED' },
      });
    });

    it('throws when the current password is wrong', async () => {
      prisma.user.findUnique.mockResolvedValue(
        mockUser({ credential: { passwordHash: bcrypt.hashSync('Different123!', 4) } }),
      );

      await expect(
        service.changeMyPassword('user-1', 'WrongCurrent!', NEW_PASSWORD),
      ).rejects.toThrow('Invalid current password');

      expect(prisma.credential.upsert).not.toHaveBeenCalled();
      expect(prisma.session.updateMany).not.toHaveBeenCalled();
    });

    it('throws "Invalid credentials" when the user has no credential', async () => {
      prisma.user.findUnique.mockResolvedValue(
        mockUser({ credential: null }),
      );

      await expect(
        service.changeMyPassword('user-1', 'Whatever123!', NEW_PASSWORD),
      ).rejects.toThrow('Invalid credentials');
    });

    it('throws "Invalid credentials" for unknown user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changeMyPassword('ghost', 'Whatever123!', NEW_PASSWORD),
      ).rejects.toThrow('Invalid credentials');
    });
  });

  // ══════════════════════════════════════════════════════════
  // PBAC — AuthorizationService integration
  // ══════════════════════════════════════════════════════════

  describe('AuthorizationService integration', () => {
    it('uses effective authorization service permissions for login tokens', async () => {
      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      authorization.getEffectiveAccess.mockResolvedValue(
        mockAccess({
          roles: ['RECEPTIONIST'],
          permissions: ['patient.read', 'appointment.read'],
        }),
      );
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      const result = await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });

      expect(result.user.roles).toEqual(['RECEPTIONIST']);
      expect(result.user.permissions).toEqual([
        'patient.read',
        'appointment.read',
      ]);
      expect(authorization.getEffectiveAccess).toHaveBeenCalledWith('user-1');
    });
  });

  // ══════════════════════════════════════════════════════════
  // TOKEN REJECTION
  // ══════════════════════════════════════════════════════════

  describe('token rejection', () => {
    it('throws "Invalid refresh token" when JWT verification fails', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      await expect(
        service.refresh({ refreshToken: 'expired-token' }),
      ).rejects.toThrow('Invalid refresh token');
    });

    it('throws "Invalid token type" when token is not refresh type', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'user-1', type: 'access' });

      await expect(
        service.refresh({ refreshToken: 'access-token' }),
      ).rejects.toThrow('Invalid token type');
    });

    it('throws "Invalid token type" when token type is missing', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'user-1' });

      await expect(
        service.refresh({ refreshToken: 'no-type-token' }),
      ).rejects.toThrow('Invalid token type');
    });
  });

  // ══════════════════════════════════════════════════════════
  // LOGOUT EDGE CASES
  // ══════════════════════════════════════════════════════════

  describe('logout edge cases', () => {
    it('succeeds even if no active sessions found', async () => {
      const result = await service.logout('user-1');
      expect(result).toBe(true);
      expect(authorization.revokeActiveSessions).toHaveBeenCalledWith('user-1');
    });

    it('creates audit log on logout', async () => {
      await service.logout('user-1');
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', action: 'LOGOUT' },
      });
    });
  });

  // ══════════════════════════════════════════════════════════
  // PBAC ADDITIONAL
  // ══════════════════════════════════════════════════════════

  describe('PBAC additional', () => {
    it('handles user with no roles and no permissions', async () => {
      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      authorization.getEffectiveAccess.mockResolvedValue(
        mockAccess({ roles: [], permissions: [] }),
      );
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      const result = await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });
      expect(result.user.roles).toHaveLength(0);
      expect(result.user.permissions).toHaveLength(0);
    });

    it('handles user with only direct permissions (no roles)', async () => {
      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      authorization.getEffectiveAccess.mockResolvedValue(
        mockAccess({ roles: [], permissions: ['treatment.read'] }),
      );
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      const result = await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });
      expect(result.user.permissions).toContain('treatment.read');
    });

    it('resets failedLoginCount to 0 on successful login', async () => {
      const user = mockUser({ failedLoginCount: 3, lockedUntil: null });
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            failedLoginCount: 0,
            lockedUntil: null,
          }),
        }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════
  // PARSE DURATION
  // ══════════════════════════════════════════════════════════

  describe('session expiry calculation', () => {
    it('creates session with correct expiry from duration', async () => {
      const result = await createService({ refreshExpires: '30d' });
      service = result.service;
      prisma = result.prisma;
      jwt = result.jwt;

      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });

      // Session created with ~30 day expiry
      const sessionCall = prisma.session.create.mock.calls[0][0];
      const expiresAt = sessionCall.data.expiresAt as Date;
      const diff = expiresAt.getTime() - Date.now();
      expect(diff).toBeGreaterThan(29 * 24 * 60 * 60 * 1000); // >= 29 days
      expect(diff).toBeLessThan(31 * 24 * 60 * 60 * 1000); // < 31 days
    });

    it('defaults to 7 days for invalid duration string', async () => {
      const result = await createService({ refreshExpires: 'invalid' });
      service = result.service;
      prisma = result.prisma;
      jwt = result.jwt;

      const user = mockUser();
      prisma.user.findUnique.mockResolvedValue(user);
      jwt.signAsync.mockResolvedValueOnce('AT').mockResolvedValueOnce('RT');

      await service.login({
        email: 'dentist@dentalcore.com',
        password: 'Password123!',
      });

      const sessionCall = prisma.session.create.mock.calls[0][0];
      const expiresAt = sessionCall.data.expiresAt as Date;
      const diff = expiresAt.getTime() - Date.now();
      expect(diff).toBeGreaterThan(6 * 24 * 60 * 60 * 1000); // >= 6 days
    });
  });
});
