export function toLocalDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isCalendarDateBefore(value: string, reference: string): boolean {
  return value < reference;
}

export function isCalendarDateAfter(value: string, reference: string): boolean {
  return value > reference;
}

function partsFor(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
}

function wallClock(date: Date, timeZone: string): { day: string; seconds: number } {
  const parts = partsFor(date, timeZone);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  const hour = Number(get('hour')) === 24 ? 0 : Number(get('hour'));
  return {
    day: `${get('year')}-${get('month')}-${get('day')}`,
    seconds: hour * 3600 + Number(get('minute')) * 60 + Number(get('second')),
  };
}

function dayNumber(day: string): number {
  return Date.UTC(
    Number(day.slice(0, 4)),
    Number(day.slice(5, 7)) - 1,
    Number(day.slice(8, 10)),
  );
}

export function startOfDateInTz(day: string, timeZone: string): Date {
  let candidate = new Date(`${day}T00:00:00`);
  for (let i = 0; i < 3; i++) {
    const { day: candidateDay, seconds } = wallClock(candidate, timeZone);
    if (candidateDay === day) {
      return new Date(candidate.getTime() - seconds * 1000);
    }
    candidate = new Date(
      candidate.getTime() + dayNumber(day) - dayNumber(candidateDay),
    );
  }
  return candidate;
}

export function wallDayInTz(date: Date, timeZone: string): string {
  return wallClock(date, timeZone).day;
}

export function startOfDayInTz(date: Date, timeZone: string): Date {
  return startOfDateInTz(wallDayInTz(date, timeZone), timeZone);
}

export function endOfDayInTz(date: Date, timeZone: string): Date {
  return new Date(startOfDayInTz(date, timeZone).getTime() + 86_400_000 - 1);
}
