import { describe, expect, test } from 'bun:test';
import {
  calendarDateBounds,
  calendarPeriodOptions,
  changeCalendarPeriod,
  parseCalendarDate,
} from './calendar-selection';

describe('calendar selection', () => {
  test('accepts dates only and clamps the day when switching to a shorter month', () => {
    expect(changeCalendarPeriod({ year: 2024, month: 0, day: 31 }, 2024, 1)).toEqual({
      year: 2024,
      month: 1,
      day: 29,
    });
    expect(changeCalendarPeriod({ year: 2024, month: 1, day: 29 }, 2025, 1)).toEqual({
      year: 2025,
      month: 1,
      day: 28,
    });
    expect(parseCalendarDate('2025-02-29')).toBeNull();
    expect(parseCalendarDate('2025-02-28T15:00')).toBeNull();
  });

  test('includes 1970 through next year and disallows widening the range', () => {
    const now = new Date().getFullYear();
    const last = `${String(now + 1)}-12-31`;
    expect(calendarDateBounds()).toEqual({ min: '1970-01-01', max: last });
    expect(calendarDateBounds('1900-01-01', '9999-12-31')).toEqual({
      min: '1970-01-01',
      max: last,
    });
    const { years } = calendarPeriodOptions(now);
    expect(years[0]?.value).toBe(1970);
    expect(years.at(-1)?.value).toBe(now + 1);
  });

  test('respects narrower custom bounds when selecting a period', () => {
    const min = '2025-11-11';
    const max = '2026-02-20';
    expect(calendarDateBounds(min, max)).toEqual({ min, max });
    expect(changeCalendarPeriod({ year: 2025, month: 10, day: 15 }, 2026, 10, min, max)).toEqual({
      year: 2026,
      month: 1,
      day: 20,
    });
    const { years, months } = calendarPeriodOptions(2026, min, max, 'en-US');
    expect(years.map(({ value }) => value)).toEqual([2025, 2026]);
    expect(months.filter(({ disabled }) => !disabled).map(({ value }) => value)).toEqual([0, 1]);
  });
});
