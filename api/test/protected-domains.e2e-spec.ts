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
      unitCost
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

  it('provides a reusable laboratory fixture helper', async () => {
    const laboratory = await createLaboratory(prisma);
    created.laboratoryIds.push(laboratory.id);

    expect(laboratory.name).toContain('Integration Lab');
  });
});
