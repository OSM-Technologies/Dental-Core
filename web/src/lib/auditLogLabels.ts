import type { AuditLog, AuditMetadata } from '@/hooks/useAuditLogs';
import { formatDateTime } from '@/lib/formatters';

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'Inicio de sesión exitoso',
  LOGIN_FAILED: 'Inicio de sesión fallido',
  LOGOUT: 'Cierre de sesión',
  SESSION_REFRESH: 'Sesión renovada',
  PASSWORD_CHANGED: 'Contraseña actualizada',
  PASSWORD_RESET_REQUESTED: 'Restablecimiento solicitado',
  PASSWORD_RESET_COMPLETED: 'Restablecimiento completado',
  USER_CREATED: 'Usuario creado',
  USER_UPDATED: 'Usuario actualizado',
  USER_DISABLED: 'Usuario deshabilitado',
  ROLE_ASSIGNED: 'Rol asignado',
  ROLE_REMOVED: 'Rol removido',
  PERMISSION_ASSIGNED: 'Permiso asignado',
  PERMISSION_REMOVED: 'Permiso removido',
  ROLE_CREATED: 'Rol creado',
  ROLE_UPDATED: 'Rol actualizado',
  ROLE_PERMISSION_ASSIGNED: 'Permiso agregado al rol',
  ROLE_PERMISSION_REMOVED: 'Permiso removido del rol',
  USER_ROLE_ASSIGNED: 'Rol asignado a usuario',
  USER_ROLE_REMOVED: 'Rol removido de usuario',
  USER_PERMISSION_ASSIGNED: 'Permiso directo asignado',
  USER_PERMISSION_REMOVED: 'Permiso directo removido',
  PBAC_ESCALATION_BLOCKED: 'Escalación PBAC bloqueada',
  CLINICAL_RECORD_CREATED: 'Expediente clínico creado',
  CLINICAL_RECORD_UPDATED: 'Expediente clínico actualizado',
  CLINICAL_INFO_ARCHIVED: 'Información clínica archivada',
  CLINICAL_NOTE_CREATED: 'Nota clínica creada',
  CLINICAL_NOTE_FINALIZED: 'Nota clínica finalizada',
  CLINICAL_NOTE_AMENDED: 'Nota clínica enmendada',
  TREATMENT_PLAN_CREATED: 'Plan de tratamiento creado',
  TREATMENT_PLAN_UPDATED: 'Plan de tratamiento actualizado',
  TREATMENT_PLAN_ITEM_ADDED: 'Tratamiento agregado al plan',
  TREATMENT_PLAN_APPROVED: 'Plan de tratamiento aprobado',
  TREATMENT_PLAN_STARTED: 'Plan de tratamiento iniciado',
  TREATMENT_PLAN_COMPLETED: 'Plan de tratamiento completado',
  TREATMENT_PLAN_CANCELLED: 'Plan de tratamiento cancelado',
  TREATMENT_PLAN_PAYMENT_CREATED: 'Pago de plan de tratamiento registrado',
  LABORATORY_CREATED: 'Laboratorio creado',
  LABORATORY_UPDATED: 'Laboratorio actualizado',
  LABORATORY_DEACTIVATED: 'Laboratorio desactivado',
  LABORATORY_REACTIVATED: 'Laboratorio reactivado',
  LABORATORY_ORDER_CREATED: 'Orden de laboratorio creada',
  LABORATORY_ORDER_UPDATED: 'Orden de laboratorio actualizada',
  LABORATORY_ORDER_REQUESTED: 'Orden de laboratorio solicitada',
  LABORATORY_ORDER_SENT: 'Orden de laboratorio enviada',
  LABORATORY_ORDER_IN_PROGRESS: 'Orden de laboratorio en proceso',
  LABORATORY_ORDER_READY: 'Orden de laboratorio lista',
  LABORATORY_ORDER_DELIVERED: 'Orden de laboratorio entregada',
  LABORATORY_ORDER_CANCELLED: 'Orden de laboratorio cancelada',
  LABORATORY_ORDER_COST_CHANGED: 'Costo de laboratorio actualizado',
  LABORATORY_ORDER_LABORATORY_CHANGED: 'Laboratorio de orden actualizado',
  LABORATORY_ORDER_EXPECTED_DELIVERY_CHANGED: 'Entrega esperada actualizada',
  PATIENT_CREATED: 'Paciente creado',
  PATIENT_UPDATED: 'Paciente actualizado',
  PATIENT_DEACTIVATED: 'Paciente desactivado',
  PATIENT_REACTIVATED: 'Paciente reactivado',
  APPOINTMENT_CANCELLED: 'Cita cancelada',
  INVENTORY_MOVEMENT_CREATED: 'Movimiento de inventario',
  INVENTORY_MOVEMENT_REVERSED: 'Movimiento de inventario revertido',
};

export const AUDIT_ACTION_OPTIONS = Object.entries(AUDIT_ACTION_LABELS).map(
  ([value, label]) => ({ value, label }),
);

const RESOURCE_LABELS: Record<string, string> = {
  user: 'Usuario',
  role: 'Rol',
  permission: 'Permiso',
  ClinicalRecord: 'Expediente',
  clinicalRecord: 'Expediente',
  TreatmentPlan: 'Plan',
  treatmentPlan: 'Plan',
  TreatmentPlanItem: 'Item de plan',
  treatmentPlanItem: 'Item de plan',
  TreatmentPlanPayment: 'Pago de plan',
  treatmentPlanPayment: 'Pago de plan',
  Laboratory: 'Laboratorio',
  laboratory: 'Laboratorio',
  LaboratoryOrder: 'Orden',
  laboratoryOrder: 'Orden',
  patient: 'Paciente',
  appointment: 'Cita',
  inventoryMovement: 'Movimiento',
};

export function abbreviateUuid(id?: string | null): string {
  if (!id) return '';
  return id.length >= 8 ? id.slice(0, 8) : id;
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function auditResourceLabel(resourceType?: string | null): string {
  if (!resourceType) return 'Sin entidad';
  return RESOURCE_LABELS[resourceType] ?? resourceType;
}

export function formatAuditDateTime(value: string): string {
  return formatDateTime(value);
}

export function actorLabel(log: Pick<AuditLog, 'user'>): string {
  if (!log.user) return 'Sistema';
  const name = `${log.user.firstName} ${log.user.lastName}`.trim();
  return name || log.user.email;
}

export function summarizeAuditLog(log: AuditLog): string {
  const changes = extractChanges(log.metadata);
  if (changes) {
    const fields = Object.keys({ ...changes.before, ...changes.after });
    if (fields.length > 0) {
      return `Cambios: ${fields.slice(0, 3).join(', ')}${
        fields.length > 3 ? '...' : ''
      }`;
    }
  }

  const metadata = asRecord(log.metadata);
  if (!metadata) return 'Sin metadata';
  const visibleKeys = Object.keys(metadata).filter((key) => key !== 'changes');
  if (visibleKeys.length === 0) return 'Metadata de cambios';
  return visibleKeys.slice(0, 3).join(', ');
}

export function extractChanges(metadata: AuditMetadata):
  | { before: Record<string, AuditMetadata>; after: Record<string, AuditMetadata> }
  | null {
  const root = asRecord(metadata);
  const changes = asRecord(root?.changes);
  if (!changes) return null;

  const before =
    asRecord(changes.before) ??
    asRecord(changes.previousValues) ??
    asRecord(changes.oldValues);
  const after =
    asRecord(changes.after) ??
    asRecord(changes.newValues) ??
    asRecord(changes.newValue);

  if (!before && !after) return null;
  return { before: before ?? {}, after: after ?? {} };
}

export function asRecord(
  value: AuditMetadata | undefined,
): Record<string, AuditMetadata> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value === null || value instanceof Date) return null;
  return value as Record<string, AuditMetadata>;
}

export function metadataDisplayValue(value: AuditMetadata | undefined): string {
  if (value === undefined || value === null) return 'Sin valor';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value, null, 2);
}
