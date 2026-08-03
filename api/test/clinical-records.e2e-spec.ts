import type { INestApplication } from '@nestjs/common';
import { loginAs } from './helpers/auth';
import { expectGraphqlSuccess, graphqlRequest } from './helpers/graphql';
import { createIntegrationPrismaClient } from './helpers/prisma';
import {
  cleanupCreatedData,
  createClinicalRecord,
  createPatient,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const UPDATE_TOOTH = `
  mutation UpdateTooth($clinicalRecordId: String!, $input: UpdateToothInput!) {
    updateToothRecord(clinicalRecordId: $clinicalRecordId, input: $input) {
      id
      toothNumber
      condition
      isCurrent
    }
  }
`;

describe('Clinical record odontogram history', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const created = {
    patientIds: [] as string[],
    clinicalRecordIds: [] as string[],
  };

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await cleanupCreatedData(prisma, created);
    created.patientIds.length = 0;
    created.clinicalRecordIds.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('keeps history while replacing the current record twice', async () => {
    const dentist = await loginAs(app, 'dentist');
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);
    const record = await createClinicalRecord(prisma, patient.id);
    created.clinicalRecordIds.push(record.id);

    const first = await graphqlRequest(app, {
      query: UPDATE_TOOTH,
      variables: {
        clinicalRecordId: record.id,
        input: { toothNumber: 16, condition: 'CARIES' },
      },
      token: dentist.accessToken,
    });
    expectGraphqlSuccess(first);

    const second = await graphqlRequest(app, {
      query: UPDATE_TOOTH,
      variables: {
        clinicalRecordId: record.id,
        input: { toothNumber: 16, condition: 'FILLED' },
      },
      token: dentist.accessToken,
    });
    expectGraphqlSuccess(second);

    const odontogram = await prisma.odontogram.findUniqueOrThrow({
      where: { clinicalRecordId: record.id },
    });
    const records = await prisma.toothRecord.findMany({
      where: { odontogramId: odontogram.id, toothNumber: 16 },
      orderBy: { createdAt: 'asc' },
    });

    expect(records).toHaveLength(2);
    expect(records.filter(({ isCurrent }) => isCurrent)).toHaveLength(1);
    expect(records.find(({ isCurrent }) => isCurrent)?.condition).toBe(
      'FILLED',
    );
    expect(records.find(({ isCurrent }) => !isCurrent)).toMatchObject({
      condition: 'CARIES',
      isCurrent: false,
    });
    expect(records.find(({ isCurrent }) => !isCurrent)?.supersededAt).not.toBe(
      null,
    );
  });
});
