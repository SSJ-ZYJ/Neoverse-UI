import { expect, test } from 'bun:test';
import { waitForAssets } from '../app/asset-state';

for (const [scenario, availableAt, expected, retries] of [
  ['all assets ready', 1, true, 0],
  ['one transiently missing asset', 2, true, 1],
  ['retry budget exhausted', 4, false, 2],
] as const) {
  test(`waitForAssets: ${scenario}`, async () => {
    let checks = 0;
    let delays = 0;
    const assets = [{ exists: async () => ++checks >= availableAt }, { exists: async () => true }];
    const delay = async () => {
      delays += 1;
    };
    expect(await waitForAssets(assets, { attempts: 3, delay })).toBe(expected);
    expect(delays).toBe(retries);
  });
}
