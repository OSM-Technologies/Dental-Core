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
  createAppointment,
  createClinicalRecord,
  createPatient,
  createStaffMember,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const PATIENT_DETAIL_QUERY = `
  query PatientDetail($patientId: String!) {
    patientDetail(patientId: $patientId) {
      patient { id firstName lastName phone }
      summary { patientId allergies }
      record { id patientId }
      appointments { id patientId status }
      plans { id patientId title }
      labOrders { id patientId }
    }
  }
`;

describe('PatientDetail consolidated query', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const created: {
    patientIds: string[];
    appointmentIds: string[];
    clinicalRecordIds: string[];
    staffIds: string[];
    userIds: string[];
  } = {
    patientIds: [],
    appointmentIds: [],
    clinicalRecordIds: [],
    staffIds: [],
    userIds: [],
  };

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await cleanupCreatedData(prisma, created);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('returns patient, summary, record, appointments, plans and lab orders in one query', async () => {
    const dentist = await loginAs(app, 'dentist');
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);
    const { user: staffUser, staff } = await createStaffMember(prisma);
    created.staffIds.push(staff.id);
    created.userIds.push(staffUser.id);
    const record = await createClinicalRecord(prisma, patient.id);
    created.clinicalRecordIds.push(record.id);
    const appointment = await createAppointment(prisma, patient.id);
    created.appointmentIds.push(appointment.id);

    const response = await graphqlRequest<{
      patientDetail: {
        patient: { id: string; firstName: string };
        summary: { patientId: string } | null;
        record: { id: string } | null;
        appointments: Array<{ id: string; status: string }>;
        plans: Array<{ id: string }>;
        labOrders: Array<{ id: string }>;
      };
    }>(app, {
      query: PATIENT_DETAIL_QUERY,
      variables: { patientId: patient.id },
      token: dentist.accessToken,
    });

    const detail = expectGraphqlSuccess(response).patientDetail;
    expect(detail.patient.id).toBe(patient.id);
    expect(detail.summary?.patientId).toBe(patient.id);
    expect(detail.record?.id).toBe(record.id);
    expect(detail.appointments.map((a) => a.id)).toContain(appointment.id);
    expect(detail.plans).toEqual([]);
    expect(detail.labOrders).toEqual([]);
  });

  it('denies access without patient.read', async () => {
    const noAccess = await loginAs(app, 'noAccess');
    const patient = await createPatient(prisma);
    created.patientIds.push(patient.id);

    const response = await graphqlRequest(app, {
      query: PATIENT_DETAIL_QUERY,
      variables: { patientId: patient.id },
      token: noAccess.accessToken,
    });

    expectGraphqlError(response, /patient\.read/i);
  });
});
