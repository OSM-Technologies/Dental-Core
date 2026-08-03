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
  createStaffMember,
} from './helpers/data';
import { createTestApp } from './helpers/test-app';

const CREATE_PATIENT = `
  mutation CreatePatient($input: CreatePatientInput!) {
    createPatient(input: $input) {
      id
      firstName
      lastName
      phone
      isActive
    }
  }
`;

const CREATE_APPOINTMENT = `
  mutation CreateAppointment($input: CreateAppointmentInput!) {
    createAppointment(input: $input) {
      id
      patientId
      staffId
      startAt
      endAt
      status
    }
  }
`;

const PATIENTS_QUERY = `
  query Patients {
    patients { items { id firstName lastName } total }
  }
`;

describe('Patients and appointments GraphQL integration', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();
  const createdPatientIds: string[] = [];
  const createdAppointmentIds: string[] = [];
  const createdStaffIds: string[] = [];
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await cleanupCreatedData(prisma, {
      appointmentIds: createdAppointmentIds.splice(0),
      patientIds: createdPatientIds.splice(0),
      staffIds: createdStaffIds.splice(0),
      userIds: createdUserIds.splice(0),
    });
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('allows reception and assistants to create patients while denying users without patient.create', async () => {
    const reception = await loginAs(app, 'reception');
    const assistant = await loginAs(app, 'assistant');
    const noAccess = await loginAs(app, 'noAccess');
    const unique = Date.now().toString().slice(-7);

    const forbidden = await graphqlRequest(app, {
      query: CREATE_PATIENT,
      variables: {
        input: {
          firstName: 'Denied',
          lastName: 'Patient',
          phone: `555${unique}`,
          dateOfBirth: '1990-01-01',
          emergencyContactName: 'Emergency',
          emergencyContactPhone: `556${unique}`,
        },
      },
      token: noAccess.accessToken,
    });
    expectGraphqlError(forbidden, /patient\.create/i);

    const assistantAllowed = await graphqlRequest<{
      createPatient: { id: string; phone: string; isActive: boolean };
    }>(app, {
      query: CREATE_PATIENT,
      variables: {
        input: {
          firstName: 'Assistant',
          lastName: 'Patient',
          phone: `557${unique}`,
          dateOfBirth: '1990-01-01',
          emergencyContactName: 'Emergency',
          emergencyContactPhone: `558${unique}`,
        },
      },
      token: assistant.accessToken,
    });
    const assistantPatient = expectGraphqlSuccess(assistantAllowed).createPatient;
    createdPatientIds.push(assistantPatient.id);
    expect(assistantPatient.isActive).toBe(true);

    const receptionAllowed = await graphqlRequest<{
      createPatient: { id: string; phone: string; isActive: boolean };
    }>(app, {
      query: CREATE_PATIENT,
      variables: {
        input: {
          firstName: 'Reception',
          lastName: 'Patient',
          phone: `559${unique}`,
          dateOfBirth: '1990-01-01',
          emergencyContactName: 'Emergency',
          emergencyContactPhone: `550${unique}`,
        },
      },
      token: reception.accessToken,
    });

    const receptionPatient = expectGraphqlSuccess(receptionAllowed).createPatient;
    createdPatientIds.push(receptionPatient.id);
    expect(receptionPatient.isActive).toBe(true);
  });

  it('lists patients only for users with patient.read', async () => {
    const noAccess = await loginAs(app, 'noAccess');
    const dentist = await loginAs(app, 'dentist');

    const forbidden = await graphqlRequest(app, {
      query: PATIENTS_QUERY,
      token: noAccess.accessToken,
    });
    expectGraphqlError(forbidden, /patient\.read/i);

    const allowed = await graphqlRequest(app, {
      query: PATIENTS_QUERY,
      token: dentist.accessToken,
    });
    expectGraphqlSuccess(allowed);
  });

  it('prevents overlapping appointments for the same professional', async () => {
    const reception = await loginAs(app, 'reception');
    const patient = await createPatient(prisma);
    const { user: staffUser, staff } = await createStaffMember(prisma);
    createdPatientIds.push(patient.id);
    createdStaffIds.push(staff.id);
    createdUserIds.push(staffUser.id);

    const startAt = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    startAt.setUTCHours(16, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + 45 * 60 * 1000);
    const input = {
      patientId: patient.id,
      staffId: staff.id,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      durationMinutes: 45,
      reason: 'Integration test',
    };

    const created = await graphqlRequest<{
      createAppointment: { id: string; status: string };
    }>(app, {
      query: CREATE_APPOINTMENT,
      variables: { input },
      token: reception.accessToken,
    });
    const appointment = expectGraphqlSuccess(created).createAppointment;
    createdAppointmentIds.push(appointment.id);
    expect(appointment.status).toBe('SCHEDULED');

    const conflict = await graphqlRequest(app, {
      query: CREATE_APPOINTMENT,
      variables: { input },
      token: reception.accessToken,
    });
    expectGraphqlError(conflict, /Time conflict/i);
  });

  it('allows only one of two simultaneous overlapping appointments', async () => {
    const reception = await loginAs(app, 'reception');
    const patient = await createPatient(prisma);
    const { user: staffUser, staff } = await createStaffMember(prisma);
    createdPatientIds.push(patient.id);
    createdStaffIds.push(staff.id);
    createdUserIds.push(staffUser.id);

    const startAt = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000);
    startAt.setUTCHours(17, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + 45 * 60 * 1000);
    const input = {
      patientId: patient.id,
      staffId: staff.id,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      durationMinutes: 45,
      reason: 'Concurrency test',
    };

    const [first, second] = await Promise.all([
      graphqlRequest<{ createAppointment: { id: string } }>(app, {
        query: CREATE_APPOINTMENT,
        variables: { input },
        token: reception.accessToken,
      }),
      graphqlRequest<{ createAppointment: { id: string } }>(app, {
        query: CREATE_APPOINTMENT,
        variables: { input },
        token: reception.accessToken,
      }),
    ]);

    const errors = [first, second]
      .map((response) => response.body.errors ?? [])
      .flat()
      .map((error) => (error as { message?: string }).message ?? '');
    const successes = [first, second].filter(
      (response) => response.body.data?.createAppointment,
    );

    expect(successes).toHaveLength(1);
    const winner = successes[0].body.data!.createAppointment;
    createdAppointmentIds.push(winner.id);

    const errorText = errors.join('\n');
    expect(errorText).toMatch(/Time conflict|modified concurrently/i);
  });
});
