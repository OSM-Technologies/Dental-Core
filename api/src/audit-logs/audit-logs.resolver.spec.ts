import { Test, TestingModule } from '@nestjs/testing';
import { REQUIRED_PERMISSIONS_KEY } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditLogsResolver } from './audit-logs.resolver';
import { AuditLogsService } from './audit-logs.service';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const mockUser = {
  sub: 'user-1',
  email: 'u@t.com',
  roles: ['ADMIN'],
  permissions: ['audit_log.read'],
  clinicId: CLINIC_ID,
};

const mockService = () => ({
  listAuditLogs: jest.fn(),
  findAuditLogById: jest.fn(),
});

describe('AuditLogsResolver', () => {
  let resolver: AuditLogsResolver;
  let service: ReturnType<typeof mockService>;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogsResolver,
        { provide: AuditLogsService, useFactory: mockService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    resolver = mod.get(AuditLogsResolver);
    service = mod.get(AuditLogsService);
  });

  it('delegates auditLogs query to the service', async () => {
    service.listAuditLogs.mockResolvedValue({
      items: [],
      total: 0,
      skip: 5,
      take: 10,
    });
    const filter = { action: 'LOGIN_SUCCESS', search: 'admin' };

    const result = await resolver.auditLogs(mockUser, filter, 5, 10);

    expect(result.total).toBe(0);
    expect(service.listAuditLogs).toHaveBeenCalledWith(
      CLINIC_ID,
      filter,
      5,
      10,
    );
  });

  it('delegates auditLogById query to the service', async () => {
    service.findAuditLogById.mockResolvedValue({ id: 'log-1' });

    const result = await resolver.auditLogById(mockUser, 'log-1');

    expect(result).toEqual({ id: 'log-1' });
    expect(service.findAuditLogById).toHaveBeenCalledWith('log-1', CLINIC_ID);
  });

  it('requires audit_log.read on both queries', () => {
    expect(
      Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, resolver.auditLogs),
    ).toEqual(['audit_log.read']);
    expect(
      Reflect.getMetadata(REQUIRED_PERMISSIONS_KEY, resolver.auditLogById),
    ).toEqual(['audit_log.read']);
  });
});
