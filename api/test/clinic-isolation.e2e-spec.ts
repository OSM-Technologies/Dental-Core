/* Verificación de aislamiento multi-clínica (H-001) — e2e spec.
 * Crea clínica B + paciente B + cita B, luego verifica que el admin (clínica A):
 * 1. NO puede ver al paciente B por ID.
 * 2. La lista de pacientes solo contiene pacientes de A.
 * 3. La cita B no es visible.
 * 4. updatePatient cross-clinic es rechazado.
 * 5. patientClinicalSummary de B es rechazado.
 */
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { AppModule } from '../src/app.module';
import { PrismaExceptionFilter } from '../src/infrastructure/database/prisma/prisma-exception.filter';
import { createIntegrationPrismaClient } from './helpers/prisma';
import { createTestApp } from './helpers/test-app';
import { CLINIC_ID, USER_IDS } from '../prisma/seeds/constants';
import { loginAs } from './helpers/auth';
import { graphqlRequest, expectGraphqlSuccess, expectGraphqlError } from './helpers/graphql';

const PATIENT_BY_ID = `query P($id: String!) { patientById(id: $id) { id firstName } }`;
const PATIENTS = `query P { patients(filter: {isActive: true}, skip: 0, take: 100) { total items { id firstName } } }`;
const APPOINTMENTS = `query A { appointments(filter: {}, skip: 0, take: 100) { id patientId } }`;
const UPDATE_PATIENT = `mutation U($id: String!, $input: UpdatePatientInput!) { updatePatient(id: $id, input: $input) { id } }`;
const SUMMARY = `query S($patientId: String!) { patientClinicalSummary(patientId: $patientId) { patientId } }`;

describe('Clinic isolation (H-001)', () => {
  let app: INestApplication;
  const prisma = createIntegrationPrismaClient();

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('blocks cross-clinic access (patient, appointments, updates, summary)', async () => {
    // Clínica B con datos propios
    const clinicB = await prisma.clinic.create({
      data: {
        id: '99999999-9999-9999-9999-999999999999',
        name: 'Clínica B (aislamiento)',
        timezone: 'America/Mexico_City',
        theme: 'light',
      },
    });
    const patientB = await prisma.patient.create({
      data: {
        clinicId: clinicB.id,
        firstName: 'Paciente',
        lastName: 'ClínicaB',
        email: `b-${Date.now()}@isolation.test`,
        phone: `+52 111 ${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
        dateOfBirth: new Date('1990-01-01'),
        emergencyContactName: 'Contacto B',
        emergencyContactPhone: '+52 999 000 0000',
      },
    });
    const apptB = await prisma.appointment.create({
      data: {
        clinicId: clinicB.id,
        patientId: patientB.id,
        staffId: '00000000-0000-4000-8000-000000000021',
        startAt: new Date(Date.now() + 5 * 86400000),
        endAt: new Date(Date.now() + 5 * 86400000 + 3600000),
        durationMinutes: 60,
        status: 'SCHEDULED',
        createdById: USER_IDS.admin,
      },
    });

    try {
      const admin = await loginAs(app, 'admin');

      // 1. patientById(B) → rechazado (404)
      const byId = await graphqlRequest(app, {
        query: PATIENT_BY_ID,
        variables: { id: patientB.id },
        token: admin.accessToken,
      });
      expect(byId.body.data?.patientById ?? null).toBeNull();
      expect(byId.body.errors).toBeDefined();

      // 2. lista de pacientes no contiene a B
      const list = await graphqlRequest<{ patients: { items: Array<{ id: string }> } }>(app, {
        query: PATIENTS,
        token: admin.accessToken,
      });
      const ids = expectGraphqlSuccess(list).patients.items.map((p) => p.id);
      expect(ids).not.toContain(patientB.id);

      // 3. citas de B no visibles
      const appts = await graphqlRequest<{ appointments: Array<{ id: string }> }>(app, {
        query: APPOINTMENTS,
        token: admin.accessToken,
      });
      const apptIds = expectGraphqlSuccess(appts).appointments.map((a) => a.id);
      expect(apptIds).not.toContain(apptB.id);

      // 4. update cross-clinic rechazado
      const upd = await graphqlRequest(app, {
        query: UPDATE_PATIENT,
        variables: { id: patientB.id, input: { firstName: 'Hack' } },
        token: admin.accessToken,
      });
      expect(upd.body.errors).toBeDefined();

      // 5. summary de B rechazado
      const summary = await graphqlRequest(app, {
        query: SUMMARY,
        variables: { patientId: patientB.id },
        token: admin.accessToken,
      });
      expect(summary.body.errors).toBeDefined();
    } finally {
      await prisma.appointment.delete({ where: { id: apptB.id } });
      await prisma.patient.delete({ where: { id: patientB.id } });
      await prisma.clinic.delete({ where: { id: clinicB.id } });
    }
  });
});
