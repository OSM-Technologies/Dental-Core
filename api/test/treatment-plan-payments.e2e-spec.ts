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
  createPatient,
  createTreatmentPlan,
  USER_IDS,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const CREATE_PAYMENT = `
  mutation CreatePayment($input: CreateTreatmentPlanPaymentInput!) {
    createTreatmentPlanPayment(input: $input) {
      id
      treatmentPlanId
      amount
      method
      paidAt
      createdById
    }
  }
`;

const PLAN_FINANCIALS = `
  query PlanFinancials($id: String!) {
    treatmentPlanById(id: $id) {
      id
      paidAmount
      balance
    }
  }
`;

const PAYMENT_HISTORY = `
  query PaymentHistory($treatmentPlanId: String!) {
    treatmentPlanPayments(treatmentPlanId: $treatmentPlanId) {
      id
      amount
      method
      paidAt
    }
  }
`;

describe('Treatment plan payments', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const created = {
    patientIds: [] as string[],
    treatmentPlanIds: [] as string[],
  };

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await cleanupCreatedData(prisma, created);
    created.patientIds.length = 0;
    created.treatmentPlanIds.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  async function createPayablePlan() {
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);
    const plan = await createTreatmentPlan(prisma, patient.id);
    created.treatmentPlanIds.push(plan.id);
    const treatment = await prisma.treatment.findFirstOrThrow({
      where: { clinicId: plan.clinicId, isActive: true },
    });
    await prisma.treatmentPlanItem.create({
      data: {
        treatmentPlanId: plan.id,
        treatmentId: treatment.id,
        quantity: 1,
        unitPrice: 100,
        subtotal: 100,
        estimatedDurationMinutes: treatment.estimatedDuration,
        plannedSessions: 1,
        treatmentSnapshot: { name: treatment.name, price: 100 },
        createdById: USER_IDS.dentistA,
      },
    });
    return plan;
  }

  it('lets reception append a payment and reflects it in history and balance', async () => {
    const reception = await loginAs(app, 'reception');
    const plan = await createPayablePlan();

    const createResponse = await graphqlRequest<{
      createTreatmentPlanPayment: { id: string; amount: number };
    }>(app, {
      query: CREATE_PAYMENT,
      variables: {
        input: {
          treatmentPlanId: plan.id,
          amount: 40,
          method: 'CARD',
        },
      },
      token: reception.accessToken,
    });
    const payment = expectGraphqlSuccess(createResponse)
      .createTreatmentPlanPayment;
    expect(payment.amount).toBe(40);

    const historyResponse = await graphqlRequest<{
      treatmentPlanPayments: Array<{ id: string; amount: number }>;
    }>(app, {
      query: PAYMENT_HISTORY,
      variables: { treatmentPlanId: plan.id },
      token: reception.accessToken,
    });
    expect(expectGraphqlSuccess(historyResponse).treatmentPlanPayments).toEqual(
      [expect.objectContaining({ id: payment.id, amount: 40 })],
    );

    const planResponse = await graphqlRequest<{
      treatmentPlanById: { paidAmount: number; balance: number };
    }>(app, {
      query: PLAN_FINANCIALS,
      variables: { id: plan.id },
      token: reception.accessToken,
    });
    expect(expectGraphqlSuccess(planResponse).treatmentPlanById).toMatchObject({
      paidAmount: 40,
      balance: 60,
    });
  });

  it('rejects overpayment and denies payment creation to a dentist', async () => {
    const reception = await loginAs(app, 'reception');
    const dentist = await loginAs(app, 'dentist');
    const plan = await createPayablePlan();
    const variables = {
      input: { treatmentPlanId: plan.id, amount: 101, method: 'CASH' },
    };

    const overpayment = await graphqlRequest(app, {
      query: CREATE_PAYMENT,
      variables,
      token: reception.accessToken,
    });
    expectGraphqlError(overpayment, /exceeds the current balance/i);

    const forbidden = await graphqlRequest(app, {
      query: CREATE_PAYMENT,
      variables: {
        input: { treatmentPlanId: plan.id, amount: 10, method: 'CASH' },
      },
      token: dentist.accessToken,
    });
    expectGraphqlError(forbidden, /treatment_plan\.payment\.create/i);
  });
});
