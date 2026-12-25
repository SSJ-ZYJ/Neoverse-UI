import { expect, test } from 'bun:test';
import { normalizeTimeInput, parseTimeInput } from './time-picker';

test('time entry preserves partial edits and accepts padded 24-hour values', () => {
  expect(normalizeTimeInput('9:3')).toBe('09:3');
  expect(normalizeTimeInput('093')).toBe('093');
  expect(normalizeTimeInput('0935')).toBe('09:35');
  expect(parseTimeInput('00:00')).toEqual({ hour: 0, minute: 0 });
  expect(parseTimeInput('23:59')).toEqual({ hour: 23, minute: 59 });
  for (const value of ['', '00:', '24:00', '02:60', '12:23:00', '-1:01']) {
    expect(parseTimeInput(value)).toBeNull();
  }
});
