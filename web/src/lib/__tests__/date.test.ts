import { describe, it, expect } from 'vitest';
import {
  startOfDayInTz,
  startOfDateInTz,
  endOfDateInTz,
  endOfDayInTz,
  toLocalDateInputValue,
  isCalendarDateBefore,
  isCalendarDateAfter,
} from '@/lib/date';

function wallClock(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

describe('startOfDayInTz', () => {
  it('returns the start of the day at 00:00 in the given timezone', () => {
    const result = startOfDayInTz(
      new Date('2026-08-02T18:30:00.000Z'),
      'America/Mexico_City',
    );
    expect(wallClock(result.toISOString(), 'America/Mexico_City')).toBe(
      '2026-08-02 00:00:00',
    );
  });

  it('handles timezones ahead of UTC', () => {
    const result = startOfDayInTz(
      new Date('2026-08-02T18:30:00.000Z'),
      'Asia/Tokyo',
    );
    expect(wallClock(result.toISOString(), 'Asia/Tokyo')).toBe(
      '2026-08-03 00:00:00',
    );
  });

  it('handles instants at midnight in the target timezone', () => {
    const result = startOfDayInTz(
      new Date('2026-08-03T06:00:00.000Z'),
      'America/Mexico_City',
    );
    expect(wallClock(result.toISOString(), 'America/Mexico_City')).toBe(
      '2026-08-03 00:00:00',
    );
  });
});

describe('endOfDayInTz', () => {
  it('returns the last millisecond of the day in the given timezone', () => {
    const start = startOfDayInTz(
      new Date('2026-08-02T18:30:00.000Z'),
      'America/Mexico_City',
    );
    const end = endOfDayInTz(
      new Date('2026-08-02T18:30:00.000Z'),
      'America/Mexico_City',
    );
    expect(wallClock(end.toISOString(), 'America/Mexico_City')).toBe(
      '2026-08-02 23:59:59',
    );
    expect(end.getTime() - start.getTime()).toBe(86_400_000 - 1);
  });

  it('builds clinic day boundaries from a calendar date independently of browser timezone', () => {
    const start = startOfDateInTz('2026-08-04', 'America/Mexico_City');
    const end = endOfDateInTz('2026-08-04', 'America/Mexico_City');

    expect(start.toISOString()).toBe('2026-08-04T06:00:00.000Z');
    expect(end.toISOString()).toBe('2026-08-05T05:59:59.999Z');
  });

  it('uses the next clinic midnight for daylight-saving transitions', () => {
    const start = startOfDateInTz('2026-03-08', 'America/Los_Angeles');
    const end = endOfDateInTz('2026-03-08', 'America/Los_Angeles');

    expect(end.getTime() - start.getTime()).toBe(23 * 3_600_000 - 1);
  });
});

describe('date helpers', () => {
  it('formats local date input value', () => {
    expect(toLocalDateInputValue(new Date(2026, 7, 2))).toBe('2026-08-02');
  });

  it('compares calendar dates as strings', () => {
    expect(isCalendarDateBefore('2026-08-01', '2026-08-02')).toBe(true);
    expect(isCalendarDateAfter('2026-08-03', '2026-08-02')).toBe(true);
  });
});
