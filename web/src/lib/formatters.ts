const LOCALE = 'es-MX';

export function formatDate(value?: string | null): string {
  if (!value) return 'Sin fecha';
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' }).format(
    new Date(value),
  );
}

export function formatDateTime(value?: string | null): string {
  if (!value) return 'Sin fecha';
  return new Intl.DateTimeFormat(LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCurrencyMXN(value?: number | null): string {
  if (value == null) return '$0.00 MXN';
  return `${new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'MXN',
  }).format(value)} MXN`;
}
