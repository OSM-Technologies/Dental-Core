export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrador',
  DENTIST: 'Odontólogo',
  ASSISTANT: 'Asistente',
  RECEPTIONIST: 'Recepcionista',
  INVENTORY_LAB_MANAGER: 'Responsable de inventario y laboratorio',
  AUDITOR: 'Auditor',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  OTHER: 'Otro',
};

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Programada',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
};

export const TREATMENT_PLAN_STATUS_LABELS: Record<string, string> = {
  PROPOSED: 'Propuesto',
  APPROVED: 'Aprobado',
  IN_PROGRESS: 'En progreso',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
};

export const SESSION_STATUS_LABELS: Record<string, string> = {
  PLANNED: 'Planeada',
  SCHEDULED: 'Programada',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

export const CLINICAL_NOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Borrador',
  FINAL: 'Final',
  AMENDED: 'Corregida',
  ARCHIVED: 'Archivada',
};

export const CLINICAL_NOTE_TYPE_LABELS: Record<string, string> = {
  GENERAL: 'General',
  INITIAL: 'Inicial',
  FOLLOW_UP: 'Seguimiento',
  EVOLUTION: 'Evolución',
  EMERGENCY: 'Emergencia',
};

export const STAFF_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  ON_LEAVE: 'De licencia',
};

export const CLINICAL_RECORD_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Activo',
  ARCHIVED: 'Archivado',
  NONE: 'Sin expediente',
};

export const GENDER_LABELS: Record<string, string> = {
  Male: 'Masculino',
  Female: 'Femenino',
  Other: 'Otro',
  'Prefer not to say': 'Prefiero no decir',
};

export function enumLabel(
  labels: Record<string, string>,
  value: string,
): string {
  return labels[value] ?? value;
}
