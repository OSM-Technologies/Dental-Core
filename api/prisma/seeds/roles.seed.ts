import type { PrismaClient } from '../../src/generated/prisma/client';
import { ROLE_CODES } from './constants';

interface RoleDef {
  code: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
}

export async function seedRoles(
  prisma: PrismaClient,
  permissionIds: Record<string, string>,
): Promise<Record<string, string>> {
  const roleDefs: RoleDef[] = [
    {
      code: ROLE_CODES.ADMIN,
      name: 'Administrador',
      description: 'Control total del sistema',
      isSystem: true,
      permissions: ['*'],
    },
    {
      code: ROLE_CODES.DENTIST,
      name: 'Odontologo',
      description:
        'Acceso a pacientes, agenda, expedientes, tratamientos y dashboard',
      isSystem: false,
      permissions: [
        'dashboard.read',
        'patient.read',
        'patient.create',
        'patient.update',
        'patient.deactivate',
        'appointment.read',
        'appointment.create',
        'appointment.update',
        'appointment.cancel',
        'treatment.read',
        'clinical_record.read',
        'clinical_record.write',
        'clinical_record.create',
        'clinical_note.create',
        'treatment_plan.read',
        'treatment_plan.write',
        'treatment_plan.approve',
      ],
    },
    {
      code: ROLE_CODES.RECEPTIONIST,
      name: 'Recepcionista',
      description: 'Pacientes, citas, dashboard. Sin acceso clinico.',
      isSystem: false,
      permissions: [
        'dashboard.read',
        'patient.read',
        'patient.create',
        'patient.update',
        'appointment.read',
        'appointment.create',
        'appointment.update',
        'appointment.cancel',
        'treatment.read',
        'clinic.read',
        'staff.read',
      ],
    },
    {
      code: ROLE_CODES.ASSISTANT,
      name: 'Asistente',
      description: 'Lectura limitada de pacientes y citas',
      isSystem: false,
      permissions: [
        'patient.read',
        'appointment.read',
        'treatment.read',
        'clinical_record.read',
        'staff.read',
        'dashboard.read',
      ],
    },
  ];

  const roleMap: Record<string, string> = {};

  for (const def of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: def.code },
      update: { name: def.name, description: def.description },
      create: {
        code: def.code,
        name: def.name,
        description: def.description,
        isSystem: def.isSystem,
        isActive: true,
      },
    });
    roleMap[def.code] = role.id;

    for (const permCode of def.permissions) {
      const permId = permissionIds[permCode];
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permId },
        },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  return roleMap;
}
