export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

export type CalendarPickerPart = 'year' | 'month';
export interface CalendarChoice {
  value: number;
  label: string;
  disabled?: boolean;
}

function calendarNumber(value: number): string {
  return String(value).padStart(2, '0');
}

export function calendarDateParts(date: Date): CalendarDateParts {
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}

export function calendarDateString(parts: CalendarDateParts): string {
  return `${String(parts.year).padStart(4, '0')}-${calendarNumber(parts.month + 1)}-${calendarNumber(parts.day)}`;
}

export function parseCalendarDate(value?: string | null): CalendarDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? { year, month, day }
    : null;
}

export function calendarDateBounds(min?: string, max?: string) {
  const first = '1970-01-01';
  const last = `${new Date().getFullYear() + 1}-12-31`;
  return {
    min: min && parseCalendarDate(min) && min > first ? min : first,
    max: max && parseCalendarDate(max) && max < last ? max : last,
  };
}

export function clampCalendarDate(parts: CalendarDateParts, min?: string, max?: string) {
  const date = calendarDateString(parts);
  const bounds = calendarDateBounds(min, max);
  if (date < bounds.min) return parseCalendarDate(bounds.min) ?? parts;
  if (date > bounds.max) return parseCalendarDate(bounds.max) ?? parts;
  return parts;
}

export function changeCalendarPeriod(
  parts: CalendarDateParts,
  year: number,
  month: number,
  min?: string,
  max?: string,
) {
  const end = new Date(year, month + 1, 0).getDate();
  return clampCalendarDate({ year, month, day: Math.min(parts.day, end) }, min, max);
}

export function calendarPeriodOptions(year: number, min?: string, max?: string, locale?: string) {
  const bounds = calendarDateBounds(min, max);
  const lower = parseCalendarDate(bounds.min);
  const upper = parseCalendarDate(bounds.max);
  const first = lower?.year ?? 1970;
  const last = upper?.year ?? new Date().getFullYear() + 1;
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', calendar: 'gregory' });
  return {
    years: Array.from({ length: last - first + 1 }, (_, index) => ({
      value: first + index,
      label: number.format(first + index),
    })),
    months: Array.from({ length: 12 }, (_, month) => ({
      value: month,
      label: monthName.format(new Date(year, month, 1)),
      disabled:
        (lower?.year === year && month < lower.month) ||
        (upper?.year === year && month > upper.month),
    })),
  };
}
