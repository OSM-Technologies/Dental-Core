import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { loginAs } from './helpers/auth';
import {
  expectGraphqlSuccess,
  graphqlRequest,
} from './helpers/graphql';
import { createIntegrationPrismaClient } from './helpers/prisma';
import {
  cleanupCreatedData,
  createAppointment,
  createInventoryItem,
  createPatient,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const CREATE_PATIENT = `
  mutation CreatePatient($input: CreatePatientInput!) {
    createPatient(input: $input) {
      id
      firstName
      isActive
    }
  }
`;

const UPDATE_PATIENT = `
  mutation UpdatePatient($id: String!, $input: UpdatePatientInput!) {
    updatePatient(id: $id, input: $input) {
      id
      firstName
    }
  }
`;

const DEACTIVATE_PATIENT = `
  mutation DeactivatePatient($id: String!) {
    deactivatePatient(id: $id) {
      id
      isActive
    }
  }
`;

const REACTIVATE_PATIENT = `
  mutation ReactivatePatient($id: String!) {
    reactivatePatient(id: $id) {
      id
      isActive
    }
  }
`;

const CANCEL_APPOINTMENT = `
  mutation CancelAppointment($id: String!, $input: CancelAppointmentInput) {
    cancelAppointment(id: $id, input: $input) {
      id
      status
    }
  }
`;

const REGISTER_STOCK_IN = `
  mutation RegisterStockEntry($input: StockMovementInput!) {
    registerStockEntry(input: $input) {
      id
      movementType
      quantity
    }
  }
`;

const AUDIT_LOGS_QUERY = `
  query AuditLogs($filter: AuditLogFilterInput) {
    auditLogs(filter: $filter, take: 20) {
      items {
        action
        resourceType
        resourceId
        metadata
        userId
      }
    }
  }
`;

describe('Domain audit log coverage', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const created: {
    patientIds: string[];
    appointmentIds: string[];
    inventoryItemIds: string[];
    inventoryCategoryIds: string[];
    userIds: string[];
  } = {
    patientIds: [],
    appointmentIds: [],
    inventoryItemIds: [],
    inventoryCategoryIds: [],
    userIds: [],
  };
  const loggedUserIds: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await prisma.auditLog.deleteMany({
      where: { userId: { in: loggedUserIds } },
    });
    loggedUserIds.splice(0);
    await cleanupCreatedData(prisma, created);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('records audit logs for patient create/update/deactivate/reactivate', async () => {
    const admin = await loginAs(app, 'admin');
    const digits = randomUUID().replace(/\D/g, '');
    const unique = digits.slice(0, 7);

    const createResponse = await graphqlRequest<{
      createPatient: { id: string };
    }>(app, {
      query: CREATE_PATIENT,
      variables: {
        input: {
          firstName: 'Audit',
          lastName: `Patient-${unique}`,
          phone: `555${unique}`,
          dateOfBirth: '1990-01-01T00:00:00.000Z',
          emergencyContactName: 'Contact',
          emergencyContactPhone: `5559${unique.slice(1, 7)}`,
        },
      },
      token: admin.accessToken,
    });
    const patientId = expectGraphqlSuccess(createResponse).createPatient.id;
    created.patientIds.push(patientId);
    loggedUserIds.push(admin.user.id);

    const updateResponse = await graphqlRequest(app, {
      query: UPDATE_PATIENT,
      variables: {
        id: patientId,
        input: { firstName: 'Audited' },
      },
      token: admin.accessToken,
    });
    expectGraphqlSuccess(updateResponse);

    await graphqlRequest(app, {
      query: DEACTIVATE_PATIENT,
      variables: { id: patientId },
      token: admin.accessToken,
    });
    await graphqlRequest(app, {
      query: REACTIVATE_PATIENT,
      variables: { id: patientId },
      token: admin.accessToken,
    });

    const listResponse = await graphqlRequest<{
      auditLogs: {
        items: Array<{
          action: string;
          resourceType: string;
          resourceId: string;
          metadata: Record<string, unknown> | null;
          userId: string | null;
        }>;
      };
    }>(app, {
      query: AUDIT_LOGS_QUERY,
      variables: { filter: { resourceId: patientId } },
      token: admin.accessToken,
    });

    const items = expectGraphqlSuccess(listResponse).auditLogs.items;
    const actions = items.map((item) => item.action).sort();
    expect(actions).toEqual(
      [
        'PATIENT_CREATED',
        'PATIENT_UPDATED',
        'PATIENT_DEACTIVATED',
        'PATIENT_REACTIVATED',
      ].sort(),
    );
    expect(items.every((item) => item.resourceType === 'patient')).toBe(true);
    expect(items.every((item) => item.userId === admin.user.id)).toBe(true);

    const updated = items.find((item) => item.action === 'PATIENT_UPDATED');
    expect(updated?.metadata).toMatchObject({
      changes: {
        before: { firstName: 'Audit' },
        after: { firstName: 'Audited' },
      },
    });
  });

  it('records an audit log when an appointment is cancelled', async () => {
    const admin = await loginAs(app, 'admin');
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);
    const appointment = await createAppointment(prisma, patient.id);
    created.appointmentIds.push(appointment.id);
    loggedUserIds.push(admin.user.id);

    const cancelResponse = await graphqlRequest<{
      cancelAppointment: { id: string; status: string };
    }>(app, {
      query: CANCEL_APPOINTMENT,
      variables: {
        id: appointment.id,
        input: { cancellationReason: 'Audit integration test' },
      },
      token: admin.accessToken,
    });
    const cancelled = expectGraphqlSuccess(cancelResponse).cancelAppointment;
    expect(cancelled.status).toBe('CANCELLED');

    const listResponse = await graphqlRequest<{
      auditLogs: {
        items: Array<{
          action: string;
          resourceType: string;
          metadata: Record<string, unknown> | null;
        }>;
      };
    }>(app, {
      query: AUDIT_LOGS_QUERY,
      variables: { filter: { resourceId: appointment.id } },
      token: admin.accessToken,
    });

    const items = expectGraphqlSuccess(listResponse).auditLogs.items;
    expect(items).toHaveLength(1);
    expect(items[0].action).toBe('APPOINTMENT_CANCELLED');
    expect(items[0].resourceType).toBe('appointment');
    expect(items[0].metadata).toMatchObject({
      cancellationReason: 'Audit integration test',
    });
  });

  it('records audit logs for inventory movements and reversals', async () => {
    const admin = await loginAs(app, 'admin');
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);
    loggedUserIds.push(admin.user.id);

    const movementResponse = await graphqlRequest<{
      registerStockEntry: { id: string; movementType: string };
    }>(app, {
      query: REGISTER_STOCK_IN,
      variables: {
        input: { inventoryItemId: item.id, quantity: 3 },
      },
      token: admin.accessToken,
    });
    const movement = expectGraphqlSuccess(movementResponse).registerStockEntry;
    expect(movement.movementType).toBe('STOCK_IN');

    const listResponse = await graphqlRequest<{
      auditLogs: {
        items: Array<{
          action: string;
          resourceType: string;
          resourceId: string;
          metadata: Record<string, unknown> | null;
        }>;
      };
    }>(app, {
      query: AUDIT_LOGS_QUERY,
      variables: { filter: { resourceType: 'inventoryMovement' } },
      token: admin.accessToken,
    });

    const items = expectGraphqlSuccess(listResponse).auditLogs.items;
    const createdLog = items.find(
      (entry) => entry.resourceId === movement.id,
    );
    expect(createdLog?.action).toBe('INVENTORY_MOVEMENT_CREATED');
    expect(createdLog?.metadata).toMatchObject({
      movementType: 'STOCK_IN',
      quantity: 3,
    });
  });
});
