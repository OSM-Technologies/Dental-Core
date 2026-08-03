import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { loginAs } from './helpers/auth';
import {
  expectGraphqlError,
  expectGraphqlSuccess,
  graphqlRequest,
} from './helpers/graphql';
import { createIntegrationPrismaClient } from './helpers/prisma';
import { USER_IDS, CLINIC_ID } from './helpers/data';
import { createTestApp } from './helpers/test-app';

const AUDIT_LOGS_QUERY = `
  query AuditLogs($filter: AuditLogFilterInput, $skip: Int, $take: Int) {
    auditLogs(filter: $filter, skip: $skip, take: $take) {
      total
      skip
      take
      items {
        id
        action
        resourceType
        resourceId
        metadata
        createdAt
        user {
          id
          firstName
          lastName
          email
          status
        }
      }
    }
  }
`;

const AUDIT_LOG_QUERY = `
  query AuditLogById($id: String!) {
    auditLogById(id: $id) {
      id
      action
      resourceType
      resourceId
      metadata
      user { email status }
    }
  }
`;

describe('Audit logs GraphQL integration', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const resourceType = `AuditE2E-${randomUUID()}`;
  const createdIds: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    const older = await prisma.auditLog.create({
      data: {
        userId: USER_IDS.admin,
        clinicId: CLINIC_ID,
        action: 'LOGIN_SUCCESS',
        resourceType,
        resourceId: 'login-event',
        metadata: { ip: '127.0.0.1' },
        createdAt: new Date('2026-07-25T08:00:00.000Z'),
      },
    });
    const newer = await prisma.auditLog.create({
      data: {
        userId: USER_IDS.admin,
        clinicId: CLINIC_ID,
        action: 'USER_UPDATED',
        resourceType,
        resourceId: 'user-event',
        metadata: {
          accessToken: 'super-secret-token',
          changes: {
            previousValues: { firstName: 'Admin' },
            newValues: { firstName: 'Administrador' },
          },
        },
        createdAt: new Date('2026-07-26T08:00:00.000Z'),
      },
    });
    createdIds.push(older.id, newer.id);
  });

  afterEach(async () => {
    await prisma.auditLog.deleteMany({ where: { id: { in: createdIds } } });
    createdIds.splice(0);
    await prisma.session.deleteMany({
      where: { userId: { in: [USER_IDS.admin, USER_IDS.auditor, USER_IDS.noAccess] } },
    });
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('allows an auditor to list and inspect sanitized audit logs', async () => {
    const auditor = await loginAs(app, 'auditor');

    const listResponse = await graphqlRequest<{
      auditLogs: {
        total: number;
        items: Array<{
          id: string;
          action: string;
          metadata: Record<string, unknown>;
          createdAt: string;
          user: { email: string };
        }>;
      };
    }>(app, {
      query: AUDIT_LOGS_QUERY,
      variables: {
        filter: {
          resourceType,
          fromDate: '2026-07-25T00:00:00.000Z',
          toDate: '2026-07-27T00:00:00.000Z',
        },
        skip: 0,
        take: 5,
      },
      token: auditor.accessToken,
    });

    const list = expectGraphqlSuccess(listResponse).auditLogs;
    expect(list.total).toBe(2);
    expect(list.items.map((item) => item.action)).toEqual([
      'USER_UPDATED',
      'LOGIN_SUCCESS',
    ]);
    expect(list.items[0].user.email).toBe('admin@dentalcore.test');
    expect(list.items[0].metadata.accessToken).toBe('[REDACTED]');

    const detailResponse = await graphqlRequest<{
      auditLogById: { metadata: Record<string, unknown> };
    }>(app, {
      query: AUDIT_LOG_QUERY,
      variables: { id: list.items[0].id },
      token: auditor.accessToken,
    });

    const detail = expectGraphqlSuccess(detailResponse).auditLogById;
    expect(JSON.stringify(detail.metadata)).not.toContain('super-secret-token');
    expect(detail.metadata.accessToken).toBe('[REDACTED]');
  });

  it('denies users without audit_log.read', async () => {
    const noAccess = await loginAs(app, 'noAccess');

    const response = await graphqlRequest(app, {
      query: AUDIT_LOGS_QUERY,
      variables: { filter: { resourceType } },
      token: noAccess.accessToken,
    });

    expectGraphqlError(response, /audit_log\.read/i);
  });
});
