import { expect, test } from 'bun:test';
import { resolveCalendarWeekStart } from './index.js';

test('calendar week starts still follow locale regions without native week metadata', () => {
  const prototype = Intl.Locale.prototype;
  const keys = ['getWeekInfo', 'weekInfo'] as const;
  const descriptors = keys.map((key) => Object.getOwnPropertyDescriptor(prototype, key));
  try {
    for (const key of keys) {
      Object.defineProperty(prototype, key, { configurable: true, value: undefined });
    }
    expect(resolveCalendarWeekStart(undefined, 'en')).toBe(0);
    expect(resolveCalendarWeekStart(undefined, 'en-GB')).toBe(1);
    expect(resolveCalendarWeekStart(undefined, 'fa-AF')).toBe(6);
    expect(resolveCalendarWeekStart(undefined, 'dv-MV')).toBe(5);
    expect(resolveCalendarWeekStart(undefined, 'en-US-u-rg-gbzzzz')).toBe(1);
    expect(resolveCalendarWeekStart(undefined, 'en-US-u-fw-wed')).toBe(3);
    expect(resolveCalendarWeekStart(0, 'en-GB')).toBe(0);
  } finally {
    keys.forEach((key, index) => {
      const descriptor = descriptors[index];
      if (descriptor === undefined) Reflect.deleteProperty(prototype, key);
      else Object.defineProperty(prototype, key, descriptor);
    });
  }
});
