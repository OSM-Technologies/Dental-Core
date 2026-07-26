import * as bcrypt from 'bcrypt';
import { TEST_CREDENTIALS } from './helpers/auth';
import { createIntegrationPrismaClient } from './helpers/prisma';
import {
  cleanupCreatedData,
  createAppointment,
  createClinicalRecord,
  createInventoryItem,
  createPatient,
  createTreatmentPlan,
  STAFF_IDS,
  USER_IDS,
} from './helpers/data';

const prisma = createIntegrationPrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Integration: Prisma Database (direct)', () => {
  it('connects to the guarded test database', async () => {
    const result = await prisma.$queryRaw<Array<{ one: number }>>`SELECT 1 AS one`;
    expect(result).toEqual([{ one: 1 }]);
    expect(process.env.POSTGRES_DATABASE).toContain('test');
  });

  it('seeds deterministic users and credentials', async () => {
    const user = await prisma.user.findUnique({
      where: { email: TEST_CREDENTIALS.admin.email },
      include: { credential: true, userRoles: { include: { role: true } } },
    });

    expect(user?.credential?.passwordHash).toBeDefined();
    await expect(
      bcrypt.compare(TEST_CREDENTIALS.admin.password, user!.credential!.passwordHash),
    ).resolves.toBe(true);
    expect(user?.userRoles.map((userRole) => userRole.role.code)).toContain(
      'ADMIN',
    );
  });

  it('seeds a no-permission active user for forbidden-path tests', async () => {
    const user = await prisma.user.findUnique({
      where: { email: TEST_CREDENTIALS.noAccess.email },
      include: { userRoles: true, directPermissions: true },
    });

    expect(user?.status).toBe('ACTIVE');
    expect(user?.userRoles).toHaveLength(0);
    expect(user?.directPermissions).toHaveLength(0);
  });

  it('creates and cleans core domain fixtures', async () => {
    const patient = await createPatient(prisma);
    const appointment = await createAppointment(prisma, patient.id);
    const record = await createClinicalRecord(prisma, patient.id);
    const plan = await createTreatmentPlan(prisma, patient.id, record.id);
    const { category, item } = await createInventoryItem(prisma);

    expect(appointment.staffId).toBe(STAFF_IDS.dentistA);
    expect(record.createdById).toBe(USER_IDS.dentistA);
    expect(plan.clinicalRecordId).toBe(record.id);
    expect(item.categoryId).toBe(category.id);

    await cleanupCreatedData(prisma, {
      patientIds: [patient.id],
      appointmentIds: [appointment.id],
      clinicalRecordIds: [record.id],
      treatmentPlanIds: [plan.id],
      inventoryCategoryIds: [category.id],
      inventoryItemIds: [item.id],
    });

    await expect(
      prisma.patient.findUnique({ where: { id: patient.id } }),
    ).resolves.toBeNull();
  });
});
