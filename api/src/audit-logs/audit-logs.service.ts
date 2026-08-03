import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  type AuditAction as PrismaAuditAction,
} from 'src/generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { sanitizeAuditMetadata } from './audit-log-sanitizer';
import { AuditLogFilterInput } from './dto/audit-log.input';
import {
  AuditLogPagePayload,
  AuditLogPayload,
  AuditLogUserPayload,
} from './dto/audit-log.payload';

const DEFAULT_TAKE = 20;
const MAX_TAKE = 100;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const USER_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  status: true,
} as const;

type AuditLogRecord = {
  id: string;
  userId: string | null;
  action: PrismaAuditAction;
  resourceType: string | null;
  resourceId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: unknown;
  createdAt: Date;
  user?: AuditLogUserPayload | null;
};

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAuditLogs(
    clinicId: string,
    filter?: AuditLogFilterInput,
    skip = 0,
    take = DEFAULT_TAKE,
  ): Promise<AuditLogPagePayload> {
    const pagination = this.normalizePagination(skip, take);
    const where = this.buildWhere(filter, clinicId);
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: { user: { select: USER_SELECT } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items: items.map((item) => this.mapAuditLog(item)),
      total,
      skip: pagination.skip,
      take: pagination.take,
    };
  }

  async findAuditLogById(id: string, clinicId: string): Promise<AuditLogPayload> {
    this.assertUuid(id, 'id');
    const auditLog = await this.prisma.auditLog.findFirst({
      where: { id, clinicId },
      include: { user: { select: USER_SELECT } },
    });
    if (!auditLog) throw new NotFoundException('Audit log not found');
    return this.mapAuditLog(auditLog);
  }

  private buildWhere(
    filter: AuditLogFilterInput | undefined,
    clinicId: string,
  ): Prisma.AuditLogWhereInput {
    const where: Prisma.AuditLogWhereInput = { clinicId };
    if (!filter) return where;

    const userId = this.normalizeString(filter.userId, 'userId', 36);
    if (userId) {
      this.assertUuid(userId, 'userId');
      where.userId = userId;
    }

    const action = this.normalizeString(filter.action, 'action', 80);
    if (action) where.action = this.normalizeAction(action);

    const resourceType = this.normalizeString(
      filter.resourceType,
      'resourceType',
      80,
    );
    if (resourceType) {
      where.resourceType = { equals: resourceType, mode: 'insensitive' };
    }

    const resourceId = this.normalizeString(
      filter.resourceId,
      'resourceId',
      120,
    );
    if (resourceId) where.resourceId = resourceId;

    const fromDate = this.parseDate(filter.fromDate, 'fromDate');
    const toDate = this.parseDate(filter.toDate, 'toDate');
    if (fromDate && toDate && fromDate > toDate) {
      throw new BadRequestException('fromDate must be before or equal to toDate');
    }
    if (fromDate || toDate) {
      where.createdAt = {
        ...(fromDate ? { gte: fromDate } : {}),
        ...(toDate ? { lte: toDate } : {}),
      };
    }

    const search = this.normalizeString(filter.search, 'search', 120);
    if (search) where.OR = this.buildSearch(search);

    return where;
  }

  private buildSearch(search: string): Prisma.AuditLogWhereInput[] {
    const matchingActions = Object.values(AuditAction).filter((action) =>
      action.toLowerCase().includes(search.toLowerCase()),
    );
    return [
      ...(matchingActions.length
        ? [{ action: { in: matchingActions as PrismaAuditAction[] } }]
        : []),
      { resourceType: { contains: search, mode: 'insensitive' } },
      { resourceId: { contains: search, mode: 'insensitive' } },
      { ipAddress: { contains: search, mode: 'insensitive' } },
      {
        user: {
          is: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      },
    ];
  }

  private normalizePagination(skip: number, take: number) {
    return {
      skip: Number.isFinite(skip) && skip > 0 ? Math.floor(skip) : 0,
      take:
        Number.isFinite(take) && take > 0
          ? Math.min(Math.floor(take), MAX_TAKE)
          : DEFAULT_TAKE,
    };
  }

  private normalizeString(
    value: string | undefined,
    fieldName: string,
    maxLength: number,
  ): string | undefined {
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string`);
    }
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (trimmed.length > maxLength) {
      throw new BadRequestException(`${fieldName} must be at most ${maxLength} characters`);
    }
    return trimmed;
  }

  private normalizeAction(action: string): PrismaAuditAction {
    if (!Object.values(AuditAction).includes(action as PrismaAuditAction)) {
      throw new BadRequestException('Invalid audit action');
    }
    return action as PrismaAuditAction;
  }

  private parseDate(value: string | undefined, fieldName: string): Date | undefined {
    const normalized = this.normalizeString(value, fieldName, 60);
    if (!normalized) return undefined;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${fieldName} must be a valid date`);
    }
    return date;
  }

  private assertUuid(value: string, fieldName: string): void {
    if (!UUID_RE.test(value)) {
      throw new BadRequestException(`${fieldName} must be a valid UUID`);
    }
  }

  private mapAuditLog(log: AuditLogRecord): AuditLogPayload {
    return {
      id: log.id,
      userId: log.userId ?? undefined,
      action: log.action,
      resourceType: log.resourceType ?? undefined,
      resourceId: log.resourceId ?? undefined,
      ipAddress: log.ipAddress ?? undefined,
      userAgent: log.userAgent ?? undefined,
      metadata:
        log.metadata === null || log.metadata === undefined
          ? null
          : sanitizeAuditMetadata(log.metadata),
      createdAt: log.createdAt,
      user: log.user ?? null,
    };
  }
}
