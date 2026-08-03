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

function nextCalendarDay(day: string): string {
  return new Date(dayNumber(day) + 86_400_000).toISOString().slice(0, 10);
}

export function startOfDateInTz(day: string, timeZone: string): Date {
  const target = dayNumber(day);
  let candidate = target;

  for (let i = 0; i < 4; i++) {
    const wall = wallClock(new Date(candidate), timeZone);
    const adjustment = target - (dayNumber(wall.day) + wall.seconds * 1000);
    candidate += adjustment;
    if (adjustment === 0) break;
  }

  return new Date(candidate);
}

export function wallDayInTz(date: Date, timeZone: string): string {
  return wallClock(date, timeZone).day;
}

export function startOfDayInTz(date: Date, timeZone: string): Date {
  return startOfDateInTz(wallDayInTz(date, timeZone), timeZone);
}

export function endOfDateInTz(day: string, timeZone: string): Date {
  return new Date(startOfDateInTz(nextCalendarDay(day), timeZone).getTime() - 1);
}

export function endOfDayInTz(date: Date, timeZone: string): Date {
  return endOfDateInTz(wallDayInTz(date, timeZone), timeZone);
}
