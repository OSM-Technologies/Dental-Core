import type { PrismaClient } from '../../src/generated/prisma/client';
import { CLINIC_ID, USER_IDS, STAFF_IDS, STAFF_ROLES } from './constants';

interface StaffDef {
  id: string;
  clinicId: string;
  userId: string;
  role: string;
  specialty: string | null;
  status: string;
  isActive: boolean;
}

export async function seedStaff(
  prisma: PrismaClient,
  data?: {
    clinicId: string;
    userIds: Record<string, string>;
  },
): Promise<{ ids: Record<string, string>; dentistIds: string[] }> {
  const staffList: StaffDef[] = [
    {
      id: STAFF_IDS.admin,
      clinicId: CLINIC_ID,
      userId: USER_IDS.admin,
      role: STAFF_ROLES.ADMIN,
      specialty: null,
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.dentistA,
      clinicId: CLINIC_ID,
      userId: USER_IDS.dentistA,
      role: STAFF_ROLES.DENTIST,
      specialty: 'ODONTOLOGIA_GENERAL',
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.dentistB,
      clinicId: CLINIC_ID,
      userId: USER_IDS.dentistB,
      role: STAFF_ROLES.DENTIST,
      specialty: 'ENDODONCIA',
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.dentistC,
      clinicId: CLINIC_ID,
      userId: USER_IDS.dentistC,
      role: STAFF_ROLES.DENTIST,
      specialty: 'ORTODONCIA',
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.dentistD,
      clinicId: CLINIC_ID,
      userId: USER_IDS.dentistD,
      role: STAFF_ROLES.DENTIST,
      specialty: 'ODONTOPEDIATRIA',
      status: 'INACTIVE',
      isActive: false,
    },
    {
      id: STAFF_IDS.reception,
      clinicId: CLINIC_ID,
      userId: USER_IDS.reception,
      role: STAFF_ROLES.RECEPTIONIST,
      specialty: null,
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.assistant,
      clinicId: CLINIC_ID,
      userId: USER_IDS.assistant,
      role: STAFF_ROLES.ASSISTANT,
      specialty: null,
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: STAFF_IDS.inventoryLabManager,
      clinicId: CLINIC_ID,
      userId: USER_IDS.inventoryLabManager,
      role: STAFF_ROLES.INVENTORY_LAB_MANAGER,
      specialty: null,
      status: 'ACTIVE',
      isActive: true,
    },
    {
      id: '00000000-0000-4000-8000-000000000028',
      clinicId: CLINIC_ID,
      userId: USER_IDS.auditor,
      role: 'AUDITOR',
      specialty: null,
      status: 'ACTIVE',
      isActive: true,
    },
  ];

  const idMap: Record<string, string> = {};
  const dentistIds: string[] = [];

  for (const staff of staffList) {
    const userId = data?.userIds[staff.userId] ?? staff.userId;
    const clinicId = data?.clinicId ?? staff.clinicId;
    const record = await prisma.staffMember.upsert({
      where: { userId },
      update: {
        clinicId,
        role: staff.role,
        specialty: staff.specialty,
        status: staff.status,
        isActive: staff.isActive,
      },
      create: {
        ...staff,
        clinicId,
        userId,
      },
    });
    idMap[staff.id] = record.id;
    if (staff.role === STAFF_ROLES.DENTIST && staff.isActive) {
      dentistIds.push(record.userId);
    }
  }

  return { ids: idMap, dentistIds };
}
