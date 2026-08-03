import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { CLINIC_ID, STAFF_IDS, USER_IDS } from '../../prisma/seeds/constants';

export interface CreatedData {
  userIds?: string[];
  staffIds?: string[];
  roleCodes?: string[];
  patientIds?: string[];
  appointmentIds?: string[];
  clinicalRecordIds?: string[];
  treatmentPlanIds?: string[];
  inventoryCategoryIds?: string[];
  inventoryItemIds?: string[];
  laboratoryIds?: string[];
  laboratoryOrderIds?: string[];
}

function suffix(): string {
  return randomUUID().slice(0, 8);
}

function digits(length: number): string {
  return randomUUID().replace(/\D/g, '').padEnd(length, '0').slice(0, length);
}

export async function effectivePermissions(
  prisma: PrismaClient,
  userId: string,
): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userRoles: {
        include: {
          role: {
            include: { rolePermissions: { include: { permission: true } } },
          },
        },
      },
      directPermissions: { include: { permission: true } },
    },
  });
  if (!user || user.status !== 'ACTIVE' || user.deletedAt) return [];

  const now = new Date();
  const permissions = new Set<string>();
  const denied = new Set<string>();

  for (const userRole of user.userRoles) {
    if (!userRole.role.isActive) continue;
    if (userRole.expiresAt && userRole.expiresAt <= now) continue;
    for (const rolePermission of userRole.role.rolePermissions) {
      if (rolePermission.permission.isActive) {
        permissions.add(rolePermission.permission.code);
      }
    }
  }

  for (const directPermission of user.directPermissions) {
    if (!directPermission.permission.isActive) continue;
    if (directPermission.expiresAt && directPermission.expiresAt <= now) {
      continue;
    }
    if (directPermission.allowed) {
      permissions.add(directPermission.permission.code);
    } else {
      denied.add(directPermission.permission.code);
    }
  }

  for (const permission of denied) permissions.delete(permission);
  return [...permissions].sort();
}

export async function createUser(
  prisma: PrismaClient,
  overrides: Partial<{
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
    withStaff: boolean;
  }> = {},
) {
  const password = overrides.password ?? 'Test123!';
  const user = await prisma.user.create({
    data: {
      firstName: overrides.firstName ?? 'Integration',
      lastName: overrides.lastName ?? 'User',
      email: overrides.email ?? `itest-${suffix()}@dentalcore.test`,
      status: overrides.status ?? 'ACTIVE',
      emailVerifiedAt: new Date(),
      credential: {
        create: { passwordHash: await bcrypt.hash(password, 8) },
      },
    },
  });

  if (overrides.withStaff) {
    await prisma.staffMember.create({
      data: {
        clinicId: CLINIC_ID,
        userId: user.id,
        role: 'DENTIST',
        specialty: 'ODONTOLOGIA_GENERAL',
        status: 'ACTIVE',
        isActive: true,
      },
    });
  }

  return user;
}

export async function createStaffMember(prisma: PrismaClient) {
  const user = await createUser(prisma, {
    firstName: 'Integration',
    lastName: 'Dentist',
  });
  const staff = await prisma.staffMember.create({
    data: {
      clinicId: CLINIC_ID,
      userId: user.id,
      role: 'DENTIST',
      specialty: 'ODONTOLOGIA_GENERAL',
      status: 'ACTIVE',
      isActive: true,
    },
  });

  return { user, staff };
}

export async function createPatient(
  prisma: PrismaClient,
  overrides: Partial<{
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string;
  }> = {},
) {
  const id = suffix();
  return prisma.patient.create({
    data: {
      clinicId: CLINIC_ID,
      firstName: overrides.firstName ?? 'Integration',
      lastName: overrides.lastName ?? 'Patient',
      email: overrides.email === null ? null : overrides.email ?? `itest-${id}@example.test`,
      phone: overrides.phone ?? `555${digits(7)}`,
      dateOfBirth: new Date('1990-01-01T00:00:00.000Z'),
      emergencyContactName: 'Emergency Contact',
      emergencyContactPhone: `55599${digits(5)}`,
    },
  });
}

export async function createAppointment(
  prisma: PrismaClient,
  patientId: string,
  overrides: Partial<{
    staffId: string;
    startAt: Date;
    durationMinutes: number;
  }> = {},
) {
  const startAt =
    overrides.startAt ?? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  startAt.setUTCHours(15, 0, 0, 0);
  const durationMinutes = overrides.durationMinutes ?? 45;
  const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);

  return prisma.appointment.create({
    data: {
      clinicId: CLINIC_ID,
      patientId,
      staffId: overrides.staffId ?? STAFF_IDS.dentistA,
      startAt,
      endAt,
      durationMinutes,
      reason: 'Integration test',
      createdById: USER_IDS.admin,
    },
  });
}

export async function createClinicalRecord(
  prisma: PrismaClient,
  patientId: string,
) {
  return prisma.clinicalRecord.create({
    data: {
      patientId,
      clinicId: CLINIC_ID,
      bloodType: 'O+',
      generalNotes: 'Integration test record',
      createdById: USER_IDS.dentistA,
    },
  });
}

export async function createTreatmentPlan(
  prisma: PrismaClient,
  patientId: string,
  clinicalRecordId?: string,
) {
  return prisma.treatmentPlan.create({
    data: {
      patientId,
      clinicId: CLINIC_ID,
      clinicalRecordId,
      title: `Integration plan ${suffix()}`,
      description: 'Integration test plan',
      createdById: USER_IDS.dentistA,
    },
  });
}

export async function createInventoryItem(prisma: PrismaClient) {
  const id = suffix();
  const category = await prisma.inventoryCategory.create({
    data: {
      clinicId: CLINIC_ID,
      name: `Integration category ${id}`,
      description: 'Integration test category',
    },
  });
  const item = await prisma.inventoryItem.create({
    data: {
      clinicId: CLINIC_ID,
      code: `IT-${id}`,
      name: `Integration item ${id}`,
      description: 'Integration test item',
      categoryId: category.id,
      unitCost: 10,
      currentStock: 5,
      minimumStock: 2,
      createdById: USER_IDS.inventoryLabManager,
    },
  });
  return { category, item };
}

export async function createLaboratory(prisma: PrismaClient) {
  return prisma.laboratory.create({
    data: {
      clinicId: CLINIC_ID,
      name: `Integration Lab ${suffix()}`,
      contactName: 'Lab Contact',
      createdById: USER_IDS.inventoryLabManager,
    },
  });
}

export async function cleanupCreatedData(
  prisma: PrismaClient,
  created: CreatedData,
): Promise<void> {
  if (created.laboratoryOrderIds?.length) {
    await prisma.laboratoryOrderHistory.deleteMany({
      where: { orderId: { in: created.laboratoryOrderIds } },
    });
    await prisma.laboratoryOrder.deleteMany({
      where: { id: { in: created.laboratoryOrderIds } },
    });
  }

  if (created.treatmentPlanIds?.length) {
    const payments = await prisma.treatmentPlanPayment.findMany({
      where: { treatmentPlanId: { in: created.treatmentPlanIds } },
      select: { id: true },
    });
    await prisma.auditLog.deleteMany({
      where: {
        resourceType: 'TreatmentPlanPayment',
        resourceId: { in: payments.map(({ id }) => id) },
      },
    });
    await prisma.treatmentPlanPayment.deleteMany({
      where: { treatmentPlanId: { in: created.treatmentPlanIds } },
    });
    await prisma.treatmentPlanSession.deleteMany({
      where: { treatmentPlanId: { in: created.treatmentPlanIds } },
    });
    await prisma.treatmentPlanItem.deleteMany({
      where: { treatmentPlanId: { in: created.treatmentPlanIds } },
    });
    await prisma.treatmentPlan.deleteMany({
      where: { id: { in: created.treatmentPlanIds } },
    });
  }

  if (created.clinicalRecordIds?.length) {
    await prisma.clinicalNote.deleteMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
    });
    await prisma.diagnosis.deleteMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
    });
    const odontograms = await prisma.odontogram.findMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
      select: { id: true },
    });
    await prisma.toothRecord.deleteMany({
      where: { odontogramId: { in: odontograms.map((o) => o.id) } },
    });
    await prisma.odontogram.deleteMany({
      where: { id: { in: odontograms.map((o) => o.id) } },
    });
    await prisma.patientMedication.deleteMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
    });
    await prisma.patientAllergy.deleteMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
    });
    await prisma.medicalHistoryEntry.deleteMany({
      where: { clinicalRecordId: { in: created.clinicalRecordIds } },
    });
    await prisma.clinicalRecord.deleteMany({
      where: { id: { in: created.clinicalRecordIds } },
    });
  }

  if (created.appointmentIds?.length) {
    await prisma.appointment.deleteMany({
      where: { id: { in: created.appointmentIds } },
    });
  }

  if (created.inventoryItemIds?.length) {
    await prisma.inventoryMovement.deleteMany({
      where: { inventoryItemId: { in: created.inventoryItemIds } },
    });
    await prisma.inventoryBatch.deleteMany({
      where: { inventoryItemId: { in: created.inventoryItemIds } },
    });
    await prisma.inventoryItem.deleteMany({
      where: { id: { in: created.inventoryItemIds } },
    });
  }

  if (created.inventoryCategoryIds?.length) {
    await prisma.inventoryCategory.deleteMany({
      where: { id: { in: created.inventoryCategoryIds } },
    });
  }

  if (created.laboratoryIds?.length) {
    await prisma.laboratory.deleteMany({
      where: { id: { in: created.laboratoryIds } },
    });
  }

  if (created.patientIds?.length) {
    await prisma.patient.deleteMany({
      where: { id: { in: created.patientIds } },
    });
  }

  if (created.staffIds?.length) {
    await prisma.staffMember.deleteMany({
      where: { id: { in: created.staffIds } },
    });
  }

  if (created.userIds?.length) {
    await prisma.staffMember.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.session.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.userPermission.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.userRole.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.credential.deleteMany({
      where: { userId: { in: created.userIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: created.userIds } },
    });
  }

  if (created.roleCodes?.length) {
    const roles = await prisma.role.findMany({
      where: { code: { in: created.roleCodes } },
      select: { id: true },
    });
    const roleIds = roles.map((role) => role.id);
    await prisma.rolePermission.deleteMany({
      where: { roleId: { in: roleIds } },
    });
    await prisma.userRole.deleteMany({ where: { roleId: { in: roleIds } } });
    await prisma.role.deleteMany({ where: { id: { in: roleIds } } });
  }
}

export { CLINIC_ID, STAFF_IDS, USER_IDS };
