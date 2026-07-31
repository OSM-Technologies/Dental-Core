import type { INestApplication } from '@nestjs/common';
import { loginAs } from './helpers/auth';
import {
  expectGraphqlError,
  expectGraphqlSuccess,
  graphqlRequest,
} from './helpers/graphql';
import { createIntegrationPrismaClient } from './helpers/prisma';
import {
  cleanupCreatedData,
  createClinicalRecord,
  createInventoryItem,
  createLaboratory,
  createPatient,
  createTreatmentPlan,
  STAFF_IDS,
  USER_IDS,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const CLINICAL_RECORD_QUERY = `
  query ClinicalRecord($patientId: String!) {
    clinicalRecordByPatientId(patientId: $patientId) {
      id
      patientId
      status
    }
  }
`;

const TREATMENT_PLAN_QUERY = `
  query TreatmentPlan($id: String!) {
    treatmentPlanById(id: $id) {
      id
      estimatedTotal
      finalTotal
      balance
      items { id unitPrice subtotal treatmentSnapshot }
    }
  }
`;

const INVENTORY_ITEM_QUERY = `
  query InventoryItem($id: String!) {
    inventoryItemById(id: $id) {
      id
      name
      currentStock
      unitCost
    }
  }
`;

const REGISTER_STOCK_ENTRY = `
  mutation RegisterStockEntry($input: StockMovementInput!) {
    registerStockEntry(input: $input) {
      id
      previousStock
      resultingStock
    }
  }
`;

const REGISTER_CONSUMPTION = `
  mutation RegisterConsumption($input: StockMovementInput!) {
    registerConsumption(input: $input) {
      id
      previousStock
      resultingStock
    }
  }
`;

const REVERSE_INVENTORY_MOVEMENT = `
  mutation ReverseInventoryMovement($input: ReverseMovementInput!) {
    reverseInventoryMovement(input: $input) {
      id
      reversedAt
      reversalReason
    }
  }
`;

const CREATE_LABORATORY = `
  mutation CreateLaboratory($input: CreateLaboratoryInput!) {
    createLaboratory(input: $input) {
      id
      name
      isActive
    }
  }
`;

const CREATE_LABORATORY_ORDER = `
  mutation CreateLaboratoryOrder($input: CreateLaboratoryOrderInput!) {
    createLaboratoryOrder(input: $input) {
      id
      treatmentPlanItemId
      status
    }
  }
`;

const CANCEL_LABORATORY_ORDER = `
  mutation CancelLaboratoryOrder($id: String!, $input: CancelLaboratoryOrderInput!) {
    cancelLaboratoryOrder(id: $id, input: $input) {
      id
      status
    }
  }
`;

describe('Protected clinical, treatment, inventory, and laboratory GraphQL domains', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const created = {
    patientIds: [] as string[],
    clinicalRecordIds: [] as string[],
    treatmentPlanIds: [] as string[],
    inventoryCategoryIds: [] as string[],
    inventoryItemIds: [] as string[],
    laboratoryIds: [] as string[],
    laboratoryOrderIds: [] as string[],
  };

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await cleanupCreatedData(prisma, {
      patientIds: created.patientIds.splice(0),
      clinicalRecordIds: created.clinicalRecordIds.splice(0),
      treatmentPlanIds: created.treatmentPlanIds.splice(0),
      inventoryCategoryIds: created.inventoryCategoryIds.splice(0),
      inventoryItemIds: created.inventoryItemIds.splice(0),
      laboratoryIds: created.laboratoryIds.splice(0),
      laboratoryOrderIds: created.laboratoryOrderIds.splice(0),
    });
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('protects clinical records from non-clinical roles', async () => {
    const patient = await createPatient(prisma);
    const record = await createClinicalRecord(prisma, patient.id);
    created.patientIds.push(patient.id);
    created.clinicalRecordIds.push(record.id);

    const reception = await loginAs(app, 'reception');
    const dentist = await loginAs(app, 'dentist');

    const forbidden = await graphqlRequest(app, {
      query: CLINICAL_RECORD_QUERY,
      variables: { patientId: patient.id },
      token: reception.accessToken,
    });
    expectGraphqlError(forbidden, /clinical_record\.read/i);

    const allowed = await graphqlRequest<{
      clinicalRecordByPatientId: { id: string; patientId: string };
    }>(app, {
      query: CLINICAL_RECORD_QUERY,
      variables: { patientId: patient.id },
      token: dentist.accessToken,
    });
    expect(expectGraphqlSuccess(allowed).clinicalRecordByPatientId.id).toBe(
      record.id,
    );
  });

  it('returns null when a patient does not have a clinical record', async () => {
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);
    const dentist = await loginAs(app, 'dentist');

    const response = await graphqlRequest<{
      clinicalRecordByPatientId: { id: string } | null;
    }>(app, {
      query: CLINICAL_RECORD_QUERY,
      variables: { patientId: patient.id },
      token: dentist.accessToken,
    });

    expect(expectGraphqlSuccess(response).clinicalRecordByPatientId).toBeNull();
  });

  it('redacts treatment-plan financial fields without financial permission', async () => {
    const patient = await createPatient(prisma);
    const record = await createClinicalRecord(prisma, patient.id);
    const plan = await createTreatmentPlan(prisma, patient.id, record.id);
    const treatment = await prisma.treatment.findFirstOrThrow({
      where: { isActive: true },
    });
    const item = await prisma.treatmentPlanItem.create({
      data: {
        treatmentPlanId: plan.id,
        treatmentId: treatment.id,
        quantity: 2,
        unitPrice: 125,
        subtotal: 250,
        estimatedDurationMinutes: 45,
        plannedSessions: 1,
        treatmentSnapshot: { name: treatment.name, price: 125 },
        createdById: USER_IDS.dentistA,
      },
    });
    created.patientIds.push(patient.id);
    created.clinicalRecordIds.push(record.id);
    created.treatmentPlanIds.push(plan.id);

    const assistant = await loginAs(app, 'assistant');
    const dentist = await loginAs(app, 'dentist');

    const redacted = await graphqlRequest<{
      treatmentPlanById: {
        finalTotal: number;
        items: Array<{ id: string; unitPrice: number; subtotal: number }>;
      };
    }>(app, {
      query: TREATMENT_PLAN_QUERY,
      variables: { id: plan.id },
      token: assistant.accessToken,
    });
    const redactedPlan = expectGraphqlSuccess(redacted).treatmentPlanById;
    expect(redactedPlan.finalTotal).toBe(0);
    expect(redactedPlan.items.find((entry) => entry.id === item.id)?.subtotal).toBe(
      0,
    );

    const visible = await graphqlRequest<{
      treatmentPlanById: {
        finalTotal: number;
        items: Array<{ id: string; unitPrice: number; subtotal: number }>;
      };
    }>(app, {
      query: TREATMENT_PLAN_QUERY,
      variables: { id: plan.id },
      token: dentist.accessToken,
    });
    const visiblePlan = expectGraphqlSuccess(visible).treatmentPlanById;
    expect(visiblePlan.finalTotal).toBe(250);
    expect(visiblePlan.items.find((entry) => entry.id === item.id)?.subtotal).toBe(
      250,
    );
  });

  it('redacts inventory unit costs without inventory.cost.read', async () => {
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);

    const assistant = await loginAs(app, 'assistant');
    const inventoryLab = await loginAs(app, 'inventoryLab');

    const redacted = await graphqlRequest<{
      inventoryItemById: { id: string; unitCost: number | null };
    }>(app, {
      query: INVENTORY_ITEM_QUERY,
      variables: { id: item.id },
      token: assistant.accessToken,
    });
    expect(expectGraphqlSuccess(redacted).inventoryItemById.unitCost).toBeNull();

    const visible = await graphqlRequest<{
      inventoryItemById: { id: string; unitCost: number | null };
    }>(app, {
      query: INVENTORY_ITEM_QUERY,
      variables: { id: item.id },
      token: inventoryLab.accessToken,
    });
    expect(expectGraphqlSuccess(visible).inventoryItemById.unitCost).toBe(10);
  });

  it('restores stock exactly once when reversing an inbound movement', async () => {
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);
    const inventoryLab = await loginAs(app, 'inventoryLab');

    const stockEntry = await graphqlRequest<{
      registerStockEntry: {
        id: string;
        previousStock: number;
        resultingStock: number;
      };
    }>(app, {
      query: REGISTER_STOCK_ENTRY,
      variables: {
        input: { inventoryItemId: item.id, quantity: 3 },
      },
      token: inventoryLab.accessToken,
    });
    const movement = expectGraphqlSuccess(stockEntry).registerStockEntry;
    expect(movement.previousStock).toBe(5);
    expect(movement.resultingStock).toBe(8);

    const reversal = await graphqlRequest<{
      reverseInventoryMovement: {
        id: string;
        reversedAt: string;
        reversalReason: string;
      };
    }>(app, {
      query: REVERSE_INVENTORY_MOVEMENT,
      variables: {
        input: { movementId: movement.id, reason: 'Integration correction' },
      },
      token: inventoryLab.accessToken,
    });
    const reversed = expectGraphqlSuccess(reversal).reverseInventoryMovement;
    expect(reversed.id).toBe(movement.id);
    expect(reversed.reversedAt).toBeTruthy();
    expect(reversed.reversalReason).toBe('Integration correction');

    const restoredItem = await graphqlRequest<{
      inventoryItemById: { id: string; currentStock: number };
    }>(app, {
      query: INVENTORY_ITEM_QUERY,
      variables: { id: item.id },
      token: inventoryLab.accessToken,
    });
    expect(
      expectGraphqlSuccess(restoredItem).inventoryItemById.currentStock,
    ).toBe(5);

    const duplicate = await graphqlRequest(app, {
      query: REVERSE_INVENTORY_MOVEMENT,
      variables: {
        input: { movementId: movement.id, reason: 'Duplicate correction' },
      },
      token: inventoryLab.accessToken,
    });
    expectGraphqlError(duplicate, /already reversed/i);

    const unchangedItem = await prisma.inventoryItem.findUniqueOrThrow({
      where: { id: item.id },
    });
    expect(Number(unchangedItem.currentStock)).toBe(5);
  });

  it('serializes concurrent consumption without losing stock', async () => {
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);
    const inventoryLab = await loginAs(app, 'inventoryLab');
    const consume = () =>
      graphqlRequest<{
        registerConsumption: {
          id: string;
          previousStock: number;
          resultingStock: number;
        };
      }>(app, {
        query: REGISTER_CONSUMPTION,
        variables: {
          input: { inventoryItemId: item.id, quantity: 3 },
        },
        token: inventoryLab.accessToken,
      });

    const responses = await Promise.all([consume(), consume()]);
    const successfulResponses = responses.filter(
      (response) => response.body.errors === undefined,
    );
    const failedResponses = responses.filter(
      (response) => response.body.errors !== undefined,
    );

    expect(successfulResponses).toHaveLength(1);
    expect(failedResponses).toHaveLength(1);
    expectGraphqlError(failedResponses[0], /insufficient stock/i);

    const [storedItem, consumptionCount] = await Promise.all([
      prisma.inventoryItem.findUniqueOrThrow({ where: { id: item.id } }),
      prisma.inventoryMovement.count({
        where: {
          inventoryItemId: item.id,
          movementType: 'CONSUMPTION',
        },
      }),
    ]);
    expect(Number(storedItem.currentStock)).toBe(2);
    expect(consumptionCount).toBe(1);
  });

  it('serializes concurrent stock entries without losing an increment', async () => {
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);
    const inventoryLab = await loginAs(app, 'inventoryLab');
    const addStock = () =>
      graphqlRequest<{
        registerStockEntry: {
          id: string;
          previousStock: number;
          resultingStock: number;
        };
      }>(app, {
        query: REGISTER_STOCK_ENTRY,
        variables: {
          input: { inventoryItemId: item.id, quantity: 3 },
        },
        token: inventoryLab.accessToken,
      });

    const responses = await Promise.all([addStock(), addStock()]);
    const movements = responses.map(
      (response) => expectGraphqlSuccess(response).registerStockEntry,
    );

    expect(
      movements
        .map((movement) => movement.previousStock)
        .sort((left, right) => left - right),
    ).toEqual([5, 8]);
    expect(
      movements
        .map((movement) => movement.resultingStock)
        .sort((left, right) => left - right),
    ).toEqual([8, 11]);

    const [storedItem, stockEntryCount] = await Promise.all([
      prisma.inventoryItem.findUniqueOrThrow({ where: { id: item.id } }),
      prisma.inventoryMovement.count({
        where: {
          inventoryItemId: item.id,
          movementType: 'STOCK_IN',
        },
      }),
    ]);
    expect(Number(storedItem.currentStock)).toBe(11);
    expect(stockEntryCount).toBe(2);
  });

  it('restores item and batch stock when reversing a batch consumption', async () => {
    const { category, item } = await createInventoryItem(prisma);
    created.inventoryCategoryIds.push(category.id);
    created.inventoryItemIds.push(item.id);
    await prisma.inventoryItem.update({
      where: { id: item.id },
      data: { requiresBatchTracking: true },
    });
    const batch = await prisma.inventoryBatch.create({
      data: {
        inventoryItemId: item.id,
        batchNumber: `Integration batch ${Date.now()}`,
        initialQuantity: 5,
        currentQuantity: 5,
      },
    });
    const inventoryLab = await loginAs(app, 'inventoryLab');

    const consumption = await graphqlRequest<{
      registerConsumption: {
        id: string;
        previousStock: number;
        resultingStock: number;
      };
    }>(app, {
      query: REGISTER_CONSUMPTION,
      variables: {
        input: {
          inventoryItemId: item.id,
          batchId: batch.id,
          quantity: 2,
        },
      },
      token: inventoryLab.accessToken,
    });
    const movement = expectGraphqlSuccess(consumption).registerConsumption;
    expect(movement.previousStock).toBe(5);
    expect(movement.resultingStock).toBe(3);

    const consumedBatch = await prisma.inventoryBatch.findUniqueOrThrow({
      where: { id: batch.id },
    });
    expect(Number(consumedBatch.currentQuantity)).toBe(3);

    const reversalInput = {
      movementId: movement.id,
      reason: 'Restore batch consumption',
    };
    const reversal = await graphqlRequest<{
      reverseInventoryMovement: { id: string; reversedAt: string };
    }>(app, {
      query: REVERSE_INVENTORY_MOVEMENT,
      variables: { input: reversalInput },
      token: inventoryLab.accessToken,
    });
    expect(
      expectGraphqlSuccess(reversal).reverseInventoryMovement.reversedAt,
    ).toBeTruthy();

    const [restoredItem, restoredBatch] = await Promise.all([
      prisma.inventoryItem.findUniqueOrThrow({ where: { id: item.id } }),
      prisma.inventoryBatch.findUniqueOrThrow({ where: { id: batch.id } }),
    ]);
    expect(Number(restoredItem.currentStock)).toBe(5);
    expect(Number(restoredBatch.currentQuantity)).toBe(5);

    const duplicate = await graphqlRequest(app, {
      query: REVERSE_INVENTORY_MOVEMENT,
      variables: { input: reversalInput },
      token: inventoryLab.accessToken,
    });
    expectGraphqlError(duplicate, /already reversed/i);

    const unchangedBatch = await prisma.inventoryBatch.findUniqueOrThrow({
      where: { id: batch.id },
    });
    expect(Number(unchangedBatch.currentQuantity)).toBe(5);
  });

  it('allows laboratory creation only to laboratory managers', async () => {
    const dentist = await loginAs(app, 'dentist');
    const inventoryLab = await loginAs(app, 'inventoryLab');
    const input = { name: `GraphQL Lab ${Date.now()}` };

    const forbidden = await graphqlRequest(app, {
      query: CREATE_LABORATORY,
      variables: { input },
      token: dentist.accessToken,
    });
    expectGraphqlError(forbidden, /laboratory\.create/i);

    const allowed = await graphqlRequest<{
      createLaboratory: { id: string; isActive: boolean };
    }>(app, {
      query: CREATE_LABORATORY,
      variables: { input: { name: `${input.name} allowed` } },
      token: inventoryLab.accessToken,
    });
    const laboratory = expectGraphqlSuccess(allowed).createLaboratory;
    created.laboratoryIds.push(laboratory.id);
    expect(laboratory.isActive).toBe(true);
  });

  it('allows only one active laboratory order per treatment plan item', async () => {
    const patient = await createPatient(prisma);
    const record = await createClinicalRecord(prisma, patient.id);
    const plan = await createTreatmentPlan(prisma, patient.id, record.id);
    const treatment = await prisma.treatment.findFirstOrThrow({
      where: { isActive: true },
    });
    const planItem = await prisma.treatmentPlanItem.create({
      data: {
        treatmentPlanId: plan.id,
        treatmentId: treatment.id,
        quantity: 1,
        unitPrice: treatment.price,
        subtotal: treatment.price,
        estimatedDurationMinutes: treatment.estimatedDuration,
        plannedSessions: 1,
        treatmentSnapshot: {
          name: treatment.name,
          price: Number(treatment.price),
        },
        createdById: USER_IDS.dentistA,
      },
    });
    const laboratory = await createLaboratory(prisma);
    created.patientIds.push(patient.id);
    created.clinicalRecordIds.push(record.id);
    created.treatmentPlanIds.push(plan.id);
    created.laboratoryIds.push(laboratory.id);
    const inventoryLab = await loginAs(app, 'inventoryLab');
    const input = {
      patientId: patient.id,
      staffId: STAFF_IDS.dentistA,
      laboratoryId: laboratory.id,
      treatmentPlanId: plan.id,
      treatmentPlanItemId: planItem.id,
      workType: 'CROWN',
      toothNumbers: [11],
      description: 'Integration laboratory work',
    };

    const first = await graphqlRequest<{
      createLaboratoryOrder: {
        id: string;
        treatmentPlanItemId: string;
        status: string;
      };
    }>(app, {
      query: CREATE_LABORATORY_ORDER,
      variables: { input },
      token: inventoryLab.accessToken,
    });
    const firstOrder = expectGraphqlSuccess(first).createLaboratoryOrder;
    created.laboratoryOrderIds.push(firstOrder.id);
    expect(firstOrder.treatmentPlanItemId).toBe(planItem.id);
    expect(firstOrder.status).toBe('DRAFT');

    const duplicate = await graphqlRequest(app, {
      query: CREATE_LABORATORY_ORDER,
      variables: {
        input: { ...input, description: 'Duplicate laboratory work' },
      },
      token: inventoryLab.accessToken,
    });
    expectGraphqlError(duplicate, /already has an active order/i);

    const activeOrders = await prisma.laboratoryOrder.count({
      where: {
        treatmentPlanItemId: planItem.id,
        archivedAt: null,
        status: { not: 'CANCELLED' },
      },
    });
    expect(activeOrders).toBe(1);

    const cancelled = await graphqlRequest<{
      cancelLaboratoryOrder: { id: string; status: string };
    }>(app, {
      query: CANCEL_LABORATORY_ORDER,
      variables: {
        id: firstOrder.id,
        input: { reason: 'Integration replacement' },
      },
      token: inventoryLab.accessToken,
    });
    expect(expectGraphqlSuccess(cancelled).cancelLaboratoryOrder.status).toBe(
      'CANCELLED',
    );

    const replacement = await graphqlRequest<{
      createLaboratoryOrder: {
        id: string;
        treatmentPlanItemId: string;
        status: string;
      };
    }>(app, {
      query: CREATE_LABORATORY_ORDER,
      variables: {
        input: { ...input, description: 'Replacement laboratory work' },
      },
      token: inventoryLab.accessToken,
    });
    const replacementOrder =
      expectGraphqlSuccess(replacement).createLaboratoryOrder;
    created.laboratoryOrderIds.push(replacementOrder.id);
    expect(replacementOrder.treatmentPlanItemId).toBe(planItem.id);
    expect(replacementOrder.status).toBe('DRAFT');

    const [totalOrders, remainingActiveOrders] = await Promise.all([
      prisma.laboratoryOrder.count({
        where: { treatmentPlanItemId: planItem.id },
      }),
      prisma.laboratoryOrder.count({
        where: {
          treatmentPlanItemId: planItem.id,
          archivedAt: null,
          status: { not: 'CANCELLED' },
        },
      }),
    ]);
    expect(totalOrders).toBe(2);
    expect(remainingActiveOrders).toBe(1);
  });

  it('provides a reusable laboratory fixture helper', async () => {
    const laboratory = await createLaboratory(prisma);
    created.laboratoryIds.push(laboratory.id);

    expect(laboratory.name).toContain('Integration Lab');
  });
});
