import { config } from 'dotenv';

if (process.env.DOTENV_CONFIG_PATH) {
  config({ path: process.env.DOTENV_CONFIG_PATH });
} else {
  config();
}

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

function isSafe(): boolean {
  const db = process.env.POSTGRES_DATABASE || '';
  const url = process.env.DATABASE_URL || '';
  const env = process.env.NODE_ENV || '';
  const allowed = process.env.ALLOW_TEST_DB_RESET;

  if (allowed !== 'true') {
    console.error(
      'Refusing to reset database: ALLOW_TEST_DB_RESET is not set to "true".',
    );
    return false;
  }

  if (!db.includes('test') && !url.includes('test')) {
    console.error(
      'Refusing to reset database because the configured database is not marked as a test database.',
    );
    console.error(`  POSTGRES_DATABASE: ${db}`);
    console.error(
      '  Expected database name to contain "test" (e.g. dental-core-test).',
    );
    return false;
  }

  console.log('Safety checks passed. Proceeding with test database reset...');
  return true;
}

const adapter = new PrismaPg({
  host: process.env.POSTGRES_HOST!,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  user: process.env.POSTGRES_USERNAME!,
  password: process.env.POSTGRES_PASSWORD!,
  database: process.env.POSTGRES_DATABASE!,
});

const prisma = new PrismaClient({ adapter });

async function reset() {
  if (!isSafe()) {
    process.exit(1);
  }

  console.log('Deleting all data from test database...');

  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.treatmentPlanSession.deleteMany(),
    prisma.treatmentPlanItem.deleteMany(),
    prisma.treatmentPlan.deleteMany(),
    prisma.toothRecord.deleteMany(),
    prisma.odontogram.deleteMany(),
    prisma.diagnosis.deleteMany(),
    prisma.clinicalNote.deleteMany(),
    prisma.patientAllergy.deleteMany(),
    prisma.patientMedication.deleteMany(),
    prisma.medicalHistoryEntry.deleteMany(),
    prisma.clinicalRecord.deleteMany(),
    prisma.appointment.deleteMany(),
    prisma.staffMember.deleteMany(),
    prisma.userRole.deleteMany(),
    prisma.userPermission.deleteMany(),
    prisma.rolePermission.deleteMany(),
    prisma.patient.deleteMany(),
    prisma.treatmentPlanItem.deleteMany(),
    prisma.treatment.deleteMany(),
    prisma.verificationToken.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.session.deleteMany(),
    prisma.credential.deleteMany(),
    prisma.user.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.role.deleteMany(),
    prisma.businessHours.deleteMany(),
    prisma.clinic.deleteMany(),
  ]);

  console.log('Reset complete. All data deleted.');
}

reset()
  .catch((e) => {
    console.error('Reset failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
