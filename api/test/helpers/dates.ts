export function daysFromNow(days: number, hours = 9, minutes = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export function minutesFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export function isoDaysFromNow(days: number, hours = 9, minutes = 0): string {
  return daysFromNow(days, hours, minutes).toISOString();
}

export function nextDayOfWeek(dayOfWeek: number, hours = 9, minutes = 0): Date {
  const d = new Date();
  const diff = (dayOfWeek - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + (diff === 0 ? 7 : diff));
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function isoNextDayOfWeek(
  dayOfWeek: number,
  hours = 9,
  minutes = 0,
): string {
  return nextDayOfWeek(dayOfWeek, hours, minutes).toISOString();
}
