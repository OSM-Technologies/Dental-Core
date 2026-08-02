import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { AuditLogsService } from './audit-logs.service';
import { daysFromNow, isoDaysFromNow } from '../../test/helpers/dates';

jest.mock('../infrastructure/database/prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const CLINIC_ID = 'clinic-1';

const createdAt = daysFromNow(-1, 8, 30);

const baseAuditLog = {
  id: '00000000-0000-0000-0000-00000000a001',
  userId: '00000000-0000-0000-0000-000000000010',
  action: 'USER_UPDATED',
  resourceType: 'user',
  resourceId: '00000000-0000-0000-0000-000000000011',
  ipAddress: '127.0.0.1',
  userAgent: 'Jest',
  metadata: {
    changes: {
      before: { firstName: 'Ana' },
      after: { firstName: 'Anita' },
    },
  },
  createdAt,
  user: {
    id: '00000000-0000-0000-0000-000000000010',
    firstName: 'Admin',
    lastName: 'DentalCore',
    email: 'admin@dentalcore.test',
    status: 'ACTIVE',
  },
};

const mockPrisma = {
  auditLog: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
  },
};

describe('AuditLogsService', () => {
  let service: AuditLogsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = mod.get(AuditLogsService);
  });

  it('lists audit logs ordered descending with pagination and included actor', async () => {
    mockPrisma.auditLog.findMany.mockResolvedValue([baseAuditLog]);
    mockPrisma.auditLog.count.mockResolvedValue(1);

    const result = await service.listAuditLogs(
      CLINIC_ID,
      {
        search: 'admin',
        userId: baseAuditLog.userId,
        action: 'USER_UPDATED',
        resourceType: 'user',
        resourceId: baseAuditLog.resourceId,
        fromDate: isoDaysFromNow(-1, 0, 0),
        toDate: isoDaysFromNow(-1, 23, 59),
      },
      10,
      50,
    );

    expect(result).toEqual({
      items: [
        expect.objectContaining({
          id: baseAuditLog.id,
          user: baseAuditLog.user,
          metadata: baseAuditLog.metadata,
        }),
      ],
      total: 1,
      skip: 10,
      take: 50,
    });
    expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 50,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        where: expect.objectContaining({
          userId: baseAuditLog.userId,
          action: 'USER_UPDATED',
          resourceType: { equals: 'user', mode: 'insensitive' },
          resourceId: baseAuditLog.resourceId,
          createdAt: {
            gte: daysFromNow(-1, 0, 0),
            lte: daysFromNow(-1, 23, 59),
          },
        }),
      }),
    );
    expect(mockPrisma.auditLog.count).toHaveBeenCalledWith({
      where: expect.any(Object),
    });
  });

  it('caps take at 100 and normalizes negative skip', async () => {
    mockPrisma.auditLog.findMany.mockResolvedValue([]);
    mockPrisma.auditLog.count.mockResolvedValue(0);

    const result = await service.listAuditLogs(CLINIC_ID, undefined, -20, 250);

    expect(result.skip).toBe(0);
    expect(result.take).toBe(100);
    expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 }),
    );
  });

  it('rejects invalid date ranges and UUID filters', async () => {
    await expect(
      service.listAuditLogs(CLINIC_ID, {
        fromDate: isoDaysFromNow(1, 0, 0),
        toDate: isoDaysFromNow(-1, 0, 0),
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.listAuditLogs(CLINIC_ID, { userId: 'not-a-uuid' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns a sanitized detail payload', async () => {
    mockPrisma.auditLog.findFirst.mockResolvedValue({
      ...baseAuditLog,
      metadata: {
        accessToken: 'plain-token',
        nested: {
          Authorization: 'Bearer secret',
          passwordHash: 'hash',
          clinicalNotes:
            'Paciente reporta dolor intenso durante las ultimas semanas y requiere seguimiento detallado.',
        },
        changes: {
          previousValues: { password: 'old-secret', name: 'Ana' },
          newValues: { sessionToken: 'new-secret', name: 'Anita' },
        },
      },
    });

    const result = await service.findAuditLogById(baseAuditLog.id, CLINIC_ID);

    expect(result.metadata).toEqual({
      accessToken: '[REDACTED]',
      nested: {
        Authorization: '[REDACTED]',
        passwordHash: '[REDACTED]',
        clinicalNotes: '[REDACTED_CLINICAL_TEXT]',
      },
      changes: {
        previousValues: { password: '[REDACTED]', name: 'Ana' },
        newValues: { sessionToken: '[REDACTED]', name: 'Anita' },
      },
    });
  });

  it('handles null metadata and missing records', async () => {
    mockPrisma.auditLog.findMany.mockResolvedValue([
      { ...baseAuditLog, metadata: null, user: null },
    ]);
    mockPrisma.auditLog.count.mockResolvedValue(1);

    const result = await service.listAuditLogs(CLINIC_ID);

    expect(result.items[0].metadata).toBeNull();
    expect(result.items[0].user).toBeNull();

    mockPrisma.auditLog.findFirst.mockResolvedValue(null);
    await expect(
      service.findAuditLogById(baseAuditLog.id, CLINIC_ID),
    ).rejects.toThrow(NotFoundException);
  });
});
