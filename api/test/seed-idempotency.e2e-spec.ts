import { runAllSeeds } from '../prisma/seeds';
import { CLINIC_ID } from '../prisma/seeds/constants';
import { createIntegrationPrismaClient } from './helpers/prisma';

const prisma = createIntegrationPrismaClient();

jest.setTimeout(120_000);

async function seededCounts() {
  const clinicalRecordWhere = { clinicalRecord: { clinicId: CLINIC_ID } };

  const [
    permissions,
    roles,
    rolePermissions,
    users,
    userRoles,
    staff,
    treatments,
    patients,
    appointments,
    clinicalRecords,
    medicalHistory,
    diagnoses,
    clinicalNotes,
    odontograms,
    toothRecords,
  ] = await Promise.all([
    prisma.permission.count(),
    prisma.role.count(),
    prisma.rolePermission.count(),
    prisma.user.count(),
    prisma.userRole.count(),
    prisma.staffMember.count({ where: { clinicId: CLINIC_ID } }),
    prisma.treatment.count({ where: { clinicId: CLINIC_ID } }),
    prisma.patient.count({ where: { clinicId: CLINIC_ID } }),
    prisma.appointment.count({ where: { clinicId: CLINIC_ID } }),
    prisma.clinicalRecord.count({ where: { clinicId: CLINIC_ID } }),
    prisma.medicalHistoryEntry.count({ where: clinicalRecordWhere }),
    prisma.diagnosis.count({ where: clinicalRecordWhere }),
    prisma.clinicalNote.count({ where: clinicalRecordWhere }),
    prisma.odontogram.count({ where: clinicalRecordWhere }),
    prisma.toothRecord.count({
      where: {
        odontogram: { clinicalRecord: { clinicId: CLINIC_ID } },
      },
    }),
  ]);

  return {
    permissions,
    roles,
    rolePermissions,
    users,
    userRoles,
    staff,
    treatments,
    patients,
    appointments,
    clinicalRecords,
    medicalHistory,
    diagnoses,
    clinicalNotes,
    odontograms,
    toothRecords,
  };
}

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Test seed idempotency', () => {
  it('keeps operational and clinical row counts stable on rerun', async () => {
    await runAllSeeds(prisma);
    const afterFirstRun = await seededCounts();

    await runAllSeeds(prisma);
    const afterSecondRun = await seededCounts();

    expect(afterSecondRun).toEqual(afterFirstRun);
    expect(afterSecondRun.clinicalRecords).toBeGreaterThan(0);
    expect(afterSecondRun.medicalHistory).toBeGreaterThan(0);
    expect(afterSecondRun.diagnoses).toBeGreaterThan(0);
    expect(afterSecondRun.clinicalNotes).toBeGreaterThan(0);
    expect(afterSecondRun.toothRecords).toBeGreaterThan(0);
  });
});
