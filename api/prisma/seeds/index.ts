import type { PrismaClient } from '../../src/generated/prisma/client';
import { seedClinic } from './clinic.seed';
import { seedPermissions } from './permissions.seed';
import { seedRoles } from './roles.seed';
import { seedUsers } from './users.seed';
import { seedStaff } from './staff.seed';
import { seedTreatments } from './treatments.seed';
import { seedPatients } from './patients.seed';
import { seedAppointments } from './appointments.seed';
import { seedClinicalRecords } from './clinical-records.seed';

export {
  seedClinic,
  seedPermissions,
  seedRoles,
  seedUsers,
  seedStaff,
  seedTreatments,
  seedPatients,
  seedAppointments,
  seedClinicalRecords,
};

export async function runAllSeeds(prisma: PrismaClient) {
  console.log('=== DentalCore Test Seed ===\n');

  const clinicId = await seedClinic(prisma);
  console.log(`  Clinic: 1 (${clinicId.substring(0, 8)}...)`);

  const permissionIds = await seedPermissions(prisma);
  console.log(`  Permissions: ${Object.keys(permissionIds).length}`);

  const roleIds = await seedRoles(prisma, permissionIds);
  console.log(`  Roles: ${Object.keys(roleIds).length}`);

  const userIds = await seedUsers(prisma, roleIds);
  console.log(`  Users: ${Object.keys(userIds).length}`);

  const { ids: staffIds, dentistIds } = await seedStaff(prisma, {
    clinicId,
    userIds,
  });
  console.log(
    `  Staff: ${Object.keys(staffIds).length} (${dentistIds.length} active dentists)`,
  );

  const treatmentData = await seedTreatments(prisma, clinicId);
  const allTreatmentIds = [
    ...treatmentData.activeIds,
    ...treatmentData.inactiveIds,
  ];
  console.log(
    `  Treatments: ${treatmentData.count} (${treatmentData.activeIds.length} active, ${treatmentData.inactiveIds.length} inactive)`,
  );

  const patientData = await seedPatients(prisma, clinicId);
  console.log(
    `  Patients: ${patientData.count} (${patientData.activeCount} active, ${patientData.inactiveCount} inactive, ${patientData.newThisWeekCount} new this week)`,
  );

  const apptResult = await seedAppointments(prisma, {
    patientIds: patientData.ids,
    activeTreatmentIds: treatmentData.activeIds,
    inactiveTreatmentIds: treatmentData.inactiveIds,
    allTreatmentIds,
    staffIds,
    userIds,
    clinicId,
  });
  console.log(`  Appointments: ${apptResult.count}`);

  const clinicalResult = await seedClinicalRecords(prisma, {
    patientIds: patientData.ids,
    activeDentistUserIds: dentistIds,
    clinicId,
  });
  console.log(`  Clinical Records: ${clinicalResult.recordCount}`);
  console.log(`  Clinical Notes: ${clinicalResult.noteCount}`);

  console.log('\n=== Seed Complete ===');

  return {
    clinicId,
    permissionCount: Object.keys(permissionIds).length,
    roleCount: Object.keys(roleIds).length,
    userCount: Object.keys(userIds).length,
    staffCount: Object.keys(staffIds).length,
    treatmentCount: treatmentData.count,
    patientCount: patientData.count,
    appointmentCount: apptResult.count,
    clinicalRecordCount: clinicalResult.recordCount,
    clinicalNoteCount: clinicalResult.noteCount,
    activePatientCount: patientData.activeCount,
    inactivePatientCount: patientData.inactiveCount,
    newPatientsThisWeek: patientData.newThisWeekCount,
  };
}
