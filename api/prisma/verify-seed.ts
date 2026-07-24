import { config } from 'dotenv';

if (process.env.DOTENV_CONFIG_PATH) {
  config({ path: process.env.DOTENV_CONFIG_PATH });
} else {
  config();
}

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';
import { TEST_USERS } from './seeds/constants';

const adapter = new PrismaPg({
  host: process.env.POSTGRES_HOST!,
  port: Number(process.env.POSTGRES_PORT) || 5432,
  user: process.env.POSTGRES_USERNAME!,
  password: process.env.POSTGRES_PASSWORD!,
  database: process.env.POSTGRES_DATABASE!,
});

const prisma = new PrismaClient({ adapter });

interface CheckResult {
  label: string;
  pass: boolean;
  detail?: string;
}

async function verify(): Promise<void> {
  const results: CheckResult[] = [];
  let exitCode = 0;

  function add(label: string, pass: boolean, detail?: string) {
    results.push({ label, pass, detail });
    const icon = pass ? 'OK' : 'FAIL';
    const detailStr = detail ? ` — ${detail}` : '';
    console.log(`  [${icon}] ${label}${detailStr}`);
    if (!pass) exitCode = 1;
  }

  console.log('=== DentalCore Seed Verification ===\n');

  // 1. Users exist and passwords are hashed
  const users = await prisma.user.findMany({ include: { credential: true } });
  add('Users exist', users.length >= 7, `found ${users.length}`);
  for (const u of TEST_USERS) {
    const user = users.find((x) => x.email === u.email);
    add(`  User ${u.email}`, !!user);
    if (user) {
      add(
        `  User ${u.email} has password hash`,
        !!user.credential?.passwordHash,
      );
      if (user.credential?.passwordHash) {
        const valid = await bcrypt.compare(
          u.password,
          user.credential.passwordHash,
        );
        add(`  User ${u.email} password matches`, valid);
        add(
          `  User ${u.email} has verified email`,
          user.emailVerifiedAt !== null,
        );
      }
    }
  }

  // 2. Clinic exists
  const clinics = await prisma.clinic.findMany();
  add('Clinic exists', clinics.length >= 1, `found ${clinics.length}`);
  if (clinics.length > 0) {
    add('Clinic is active', clinics[0].isActive);
    const hours = await prisma.businessHours.findMany({
      where: { clinicId: clinics[0].id },
    });
    add('Business hours exist', hours.length === 7, `found ${hours.length}`);
  }

  // 3. Roles and permissions exist
  const roles = await prisma.role.findMany({
    include: { rolePermissions: true },
  });
  add('Roles exist', roles.length >= 4, `found ${roles.length}`);
  const permissionCount = await prisma.permission.count();
  add('Permissions exist', permissionCount >= 20, `found ${permissionCount}`);

  // 4. Role-permission relationships
  for (const role of roles) {
    add(
      `  Role ${role.code} has permissions`,
      role.rolePermissions.length > 0,
      `${role.rolePermissions.length} permissions`,
    );
  }
  const adminRole = roles.find((r) => r.code === 'ADMIN');
  if (adminRole) {
    const hasWildcard = adminRole.rolePermissions.some((rp) => rp.permissionId);
    add(
      '  Admin role has permissions assigned',
      adminRole.rolePermissions.length > 0,
    );
  }

  // 5. Users have roles with effective permissions
  for (const u of TEST_USERS) {
    const userRoleCount = await prisma.userRole.count({
      where: { userId: u.id },
    });
    add(`  ${u.email} has roles`, userRoleCount > 0, `${userRoleCount} roles`);
  }

  // 6. Staff members
  const staff = await prisma.staffMember.findMany({
    include: { clinic: true },
  });
  add('Staff members exist', staff.length >= 6, `found ${staff.length}`);
  const activeDentists = staff.filter(
    (s) => s.role === 'DENTIST' && s.isActive,
  );
  add(
    'Active dentists',
    activeDentists.length >= 3,
    `${activeDentists.length} active dentists`,
  );
  const inactiveStaff = staff.filter((s) => !s.isActive);
  add(
    'Inactive staff exists',
    inactiveStaff.length >= 1,
    `${inactiveStaff.length} inactive`,
  );
  for (const s of staff) {
    add(`  Staff ${s.id.substring(0, 8)} links to clinic`, s.clinic !== null);
  }

  // 7. Patients
  const patients = await prisma.patient.findMany();
  add('Patients exist', patients.length >= 12, `found ${patients.length}`);
  const activePatients = patients.filter((p) => p.isActive && !p.deletedAt);
  const inactivePatients = patients.filter((p) => !p.isActive || p.deletedAt);
  add(
    'Active patients',
    activePatients.length >= 10,
    `${activePatients.length} active`,
  );
  add(
    'Inactive patients',
    inactivePatients.length >= 1,
    `${inactivePatients.length} inactive`,
  );

  // Check unique phones
  const phoneSet = new Set(patients.map((p) => p.phone));
  add('Patient phones are unique', phoneSet.size === patients.length);

  const withEmail = patients.filter((p) => p.email);
  add('Patients with email', withEmail.length > 0, `${withEmail.length}`);
  const withoutEmail = patients.filter((p) => !p.email);
  add(
    'Patients without email',
    withoutEmail.length > 0,
    `${withoutEmail.length}`,
  );

  const withAllergies = patients.filter((p) => p.allergies);
  add(
    'Patients with allergies',
    withAllergies.length >= 2,
    `${withAllergies.length}`,
  );

  // Check new this week
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);
  const newThisWeek = patients.filter((p) => p.createdAt >= sevenDaysAgo);
  add(
    'New patients this week',
    newThisWeek.length >= 2,
    `${newThisWeek.length}`,
  );

  // 8. Treatments
  const treatments = await prisma.treatment.findMany();
  add(
    'Treatments exist',
    treatments.length >= 10,
    `found ${treatments.length}`,
  );
  const activeTreatments = treatments.filter((t) => t.isActive);
  const inactiveTreatments = treatments.filter((t) => !t.isActive);
  add(
    'Active treatments',
    activeTreatments.length >= 10,
    `${activeTreatments.length} active`,
  );
  add(
    'Inactive treatments',
    inactiveTreatments.length >= 1,
    `${inactiveTreatments.length} inactive`,
  );

  // 9. Appointments
  const appointments = await prisma.appointment.findMany({
    include: { patient: true, staff: true, treatment: true },
  });
  add(
    'Appointments exist',
    appointments.length >= 20,
    `found ${appointments.length}`,
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const todayAppts = appointments.filter(
    (a) => a.startAt >= today && a.startAt < tomorrow,
  );
  add(
    'Appointments today',
    todayAppts.length >= 3,
    `${todayAppts.length} today`,
  );

  const futureAppts = appointments.filter((a) => a.startAt >= tomorrow);
  add(
    'Future appointments',
    futureAppts.length >= 2,
    `${futureAppts.length} upcoming`,
  );

  const pastAppts = appointments.filter((a) => a.startAt < today);
  add('Past appointments', pastAppts.length >= 10, `${pastAppts.length} past`);

  const statuses = new Set(appointments.map((a) => a.status));
  add(
    'Various appointment statuses',
    statuses.size >= 4,
    `${[...statuses].join(', ')}`,
  );

  const completed = appointments.filter((a) => a.status === 'COMPLETED');
  const cancelled = appointments.filter((a) => a.status === 'CANCELLED');
  const noShow = appointments.filter((a) => a.status === 'NO_SHOW');
  add('Completed appointments', completed.length >= 5, `${completed.length}`);
  add('Cancelled appointments', cancelled.length >= 1, `${cancelled.length}`);
  add('No-show appointments', noShow.length >= 1, `${noShow.length}`);

  // 10. Appointment relations
  for (const a of appointments.slice(0, 3)) {
    add(
      `  Appt relates to patient`,
      a.patient !== null && a.patient !== undefined,
    );
    add(`  Appt relates to staff`, a.staff !== null && a.staff !== undefined);
  }

  // 11. Clinical records
  const records = await prisma.clinicalRecord.findMany({
    include: { patient: true },
  });
  add('Clinical records exist', records.length >= 3, `found ${records.length}`);
  for (const r of records) {
    add(
      `  Clinical record links to patient`,
      r.patient !== null,
      `${r.patientId.substring(0, 8)}`,
    );
  }

  const notes = await prisma.clinicalNote.findMany();
  add('Clinical notes exist', notes.length >= 2, `found ${notes.length}`);

  const allergies = await prisma.patientAllergy.findMany();
  add(
    'Patient allergies exist',
    allergies.length >= 2,
    `found ${allergies.length}`,
  );
  const severeAllergies = allergies.filter((a) => a.severity === 'SEVERE');
  add(
    'Severe allergies exist',
    severeAllergies.length >= 1,
    `${severeAllergies.length}`,
  );

  const medications = await prisma.patientMedication.findMany();
  add(
    'Patient medications exist',
    medications.length >= 1,
    `found ${medications.length}`,
  );

  const odontograms = await prisma.odontogram.findMany();
  add(
    'Odontograms exist',
    odontograms.length >= 1,
    `found ${odontograms.length}`,
  );

  const toothRecords = await prisma.toothRecord.findMany();
  add(
    'Tooth records exist',
    toothRecords.length >= 4,
    `found ${toothRecords.length}`,
  );

  const diagnoses = await prisma.diagnosis.findMany();
  add('Diagnoses exist', diagnoses.length >= 1, `found ${diagnoses.length}`);

  const plans = await prisma.treatmentPlan.findMany();
  add('Treatment plans exist', plans.length >= 1, `found ${plans.length}`);

  console.log(
    `\n=== Verification: ${results.filter((r) => !r.pass).length} failures ===\n`,
  );

  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}

verify()
  .catch((e) => {
    console.error('Verification failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
