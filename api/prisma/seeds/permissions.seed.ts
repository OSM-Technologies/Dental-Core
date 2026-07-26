import type { PrismaClient } from '../../src/generated/prisma/client';

const PERMISSIONS = [
  { code: '*', name: 'Acceso completo', module: 'system', action: 'all' },
  {
    code: 'dashboard.read',
    name: 'Ver dashboard',
    module: 'dashboard',
    action: 'read',
  },
  {
    code: 'patient.read',
    name: 'Ver pacientes',
    module: 'patient',
    action: 'read',
  },
  {
    code: 'patient.create',
    name: 'Crear pacientes',
    module: 'patient',
    action: 'create',
  },
  {
    code: 'patient.update',
    name: 'Actualizar pacientes',
    module: 'patient',
    action: 'update',
  },
  {
    code: 'patient.deactivate',
    name: 'Desactivar pacientes',
    module: 'patient',
    action: 'deactivate',
  },
  {
    code: 'appointment.read',
    name: 'Ver citas',
    module: 'appointment',
    action: 'read',
  },
  {
    code: 'appointment.create',
    name: 'Crear citas',
    module: 'appointment',
    action: 'create',
  },
  {
    code: 'appointment.update',
    name: 'Actualizar citas',
    module: 'appointment',
    action: 'update',
  },
  {
    code: 'appointment.cancel',
    name: 'Cancelar citas',
    module: 'appointment',
    action: 'cancel',
  },
  {
    code: 'treatment.read',
    name: 'Ver tratamientos',
    module: 'treatment',
    action: 'read',
  },
  {
    code: 'treatment.write',
    name: 'Administrar tratamientos',
    module: 'treatment',
    action: 'write',
  },
  {
    code: 'treatment.create',
    name: 'Crear tratamientos',
    module: 'treatment',
    action: 'create',
  },
  {
    code: 'treatment.update',
    name: 'Actualizar tratamientos',
    module: 'treatment',
    action: 'update',
  },
  { code: 'staff.read', name: 'Ver personal', module: 'staff', action: 'read' },
  {
    code: 'staff.write',
    name: 'Administrar personal',
    module: 'staff',
    action: 'write',
  },
  {
    code: 'clinic.read',
    name: 'Ver configuracion',
    module: 'clinic',
    action: 'read',
  },
  {
    code: 'clinic.write',
    name: 'Editar configuracion',
    module: 'clinic',
    action: 'write',
  },
  {
    code: 'clinical_record.read',
    name: 'Ver expedientes',
    module: 'clinical_record',
    action: 'read',
  },
  {
    code: 'clinical_record.write',
    name: 'Editar expedientes',
    module: 'clinical_record',
    action: 'write',
  },
  {
    code: 'clinical_record.create',
    name: 'Crear expedientes',
    module: 'clinical_record',
    action: 'create',
  },
  {
    code: 'clinical_record.archive',
    name: 'Archivar expedientes',
    module: 'clinical_record',
    action: 'archive',
  },
  {
    code: 'clinical_note.create',
    name: 'Crear notas clinicas',
    module: 'clinical_note',
    action: 'create',
  },
  {
    code: 'treatment_plan.read',
    name: 'Ver planes de tratamiento',
    module: 'treatment_plan',
    action: 'read',
  },
  {
    code: 'treatment_plan.write',
    name: 'Editar planes de tratamiento',
    module: 'treatment_plan',
    action: 'write',
  },
  {
    code: 'treatment_plan.approve',
    name: 'Aprobar planes de tratamiento',
    module: 'treatment_plan',
    action: 'approve',
  },
  {
    code: 'laboratory.read',
    name: 'Ver laboratorios',
    module: 'laboratory',
    action: 'read',
  },
  {
    code: 'laboratory.create',
    name: 'Crear laboratorios',
    module: 'laboratory',
    action: 'create',
  },
  {
    code: 'laboratory.update',
    name: 'Editar laboratorios',
    module: 'laboratory',
    action: 'update',
  },
  {
    code: 'laboratory.deactivate',
    name: 'Desactivar laboratorios',
    module: 'laboratory',
    action: 'deactivate',
  },
  {
    code: 'laboratory_order.read',
    name: 'Ver ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'read',
  },
  {
    code: 'laboratory_order.create',
    name: 'Crear ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'create',
  },
  {
    code: 'laboratory_order.update',
    name: 'Editar ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'update',
  },
  {
    code: 'laboratory_order.request',
    name: 'Solicitar ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'request',
  },
  {
    code: 'laboratory_order.send',
    name: 'Enviar ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'send',
  },
  {
    code: 'laboratory_order.mark_in_progress',
    name: 'Marcar ordenes de laboratorio en progreso',
    module: 'laboratory_order',
    action: 'mark_in_progress',
  },
  {
    code: 'laboratory_order.mark_ready',
    name: 'Marcar ordenes de laboratorio listas',
    module: 'laboratory_order',
    action: 'mark_ready',
  },
  {
    code: 'laboratory_order.deliver',
    name: 'Entregar ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'deliver',
  },
  {
    code: 'laboratory_order.cancel',
    name: 'Cancelar ordenes de laboratorio',
    module: 'laboratory_order',
    action: 'cancel',
  },
  {
    code: 'laboratory_order.cost.read',
    name: 'Ver costos de laboratorio',
    module: 'laboratory_order',
    action: 'cost.read',
  },
] as const;

type PermissionCode = (typeof PERMISSIONS)[number]['code'];

export async function seedPermissions(
  prisma: PrismaClient,
): Promise<Record<PermissionCode, string>> {
  const map = {} as Record<string, string>;

  for (const perm of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { name: perm.name, module: perm.module, action: perm.action },
      create: {
        code: perm.code,
        name: perm.name,
        module: perm.module,
        action: perm.action,
        isActive: true,
      },
    });
    map[perm.code] = record.id;
  }

  return map;
}
