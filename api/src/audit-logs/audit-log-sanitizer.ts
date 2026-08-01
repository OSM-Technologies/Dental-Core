const REDACTED = '[REDACTED]';
const REDACTED_CLINICAL_TEXT = '[REDACTED_CLINICAL_TEXT]';
const REDACTED_CLINICAL_DATA = '[REDACTED_CLINICAL_DATA]';

const SENSITIVE_KEY_PARTS = [
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'authorization',
  'cookie',
  'sessiontoken',
];

const CLINICAL_KEY_PARTS = [
  'clinicalnote',
  'clinicalnotes',
  'generalnotes',
  'medicalhistory',
  'diagnosis',
  'diagnoses',
  'odontogram',
  'allergy',
  'allergies',
  'medication',
  'medications',
  'anamnesis',
  'prescription',
  'observation',
  'observations',
  'evolutionnote',
  'evolutionnotes',
  'patientnotes',
  'treatmentnotes',
];

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);
  return SENSITIVE_KEY_PARTS.some((part) => normalized.includes(part));
}

function isClinicalKey(key: string): boolean {
  const normalized = normalizeKey(key);
  return CLINICAL_KEY_PARTS.some((part) => normalized.includes(part));
}

export function sanitizeAuditMetadata(value: unknown): unknown {
  return sanitizeValue(value);
}

function sanitizeValue(value: unknown, key?: string): unknown {
  if (key && isSensitiveKey(key)) return REDACTED;

  if (key && isClinicalKey(key)) {
    if (typeof value === 'string') return REDACTED_CLINICAL_TEXT;
    if (value && typeof value === 'object') return REDACTED_CLINICAL_DATA;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([entryKey, entry]) => [
      entryKey,
      sanitizeValue(entry, entryKey),
    ]),
  );
}
