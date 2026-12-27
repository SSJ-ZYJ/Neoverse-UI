import { expect, test } from 'bun:test';
import { resolveDistribution } from '../components/display/data/distribution.js';

test('a single count retains its exact share after zero and much larger categories', () => {
  const { total, entries } = resolveDistribution([
    { id: 'common', label: 'Common', value: 10000 },
    { id: 'missing', label: 'Missing', value: 0 },
    { id: 'rare', label: 'Rare', value: 1, tone: 'warning' },
  ]);
  expect(total).toBe(10001);
  expect(entries.map(({ id, value, offset }) => [id, value, offset])).toEqual([
    ['common', 10000, 0],
    ['missing', 0, 10000],
    ['rare', 1, 10000],
  ]);
  expect(entries[2]?.tone).toBe('warning');
});

test('invalid counts do not displace valid segments or change the comparison scale', () => {
  const items = [NaN, -1, 0.25, Infinity, 0.5].map((value, index) => ({
    id: String(index),
    label: String(index),
    value,
  }));
  const { entries, total } = resolveDistribution(items);
  expect(entries.map((entry) => entry.value)).toEqual([0, 0, 0.25, 0, 0.5]);
  expect(total).toBe(0.75);
  expect(entries[4]?.offset).toBe(0.25);
  expect(resolveDistribution(items, 'bars').maximum).toBe(0.5);
});

test('empty and zero-only comparisons retain a usable scale with no filled bars', () => {
  const empty = resolveDistribution([], 'bars');
  expect(empty.maximum).toBeGreaterThan(0);
  const zeros = resolveDistribution([{ id: 'open', label: 'Open', value: 0 }], 'bars');
  expect(zeros.entries[0]?.value).toBe(0);
  expect(zeros.maximum).toBeGreaterThan(0);
});
