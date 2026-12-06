import { describe, expect, test } from 'bun:test';
import { clampSplitPaneSize, splitPaneLayoutStyle } from '../components/layout/split-pane.js';
import {
  containerLayoutStyle,
  gridItemLayoutStyle,
  gridLayoutStyle,
  normalizeAppShellPlacement,
  stackLayoutStyle,
} from '../semantic/layout-values.js';

describe('responsive layout values', () => {
  test('normalizes application shell placement without reading a viewport or mutating inputs', () => {
    const onlyWide = Object.freeze({ xl: 'side' } as const);
    expect(normalizeAppShellPlacement()).toEqual({ lg: 'auto', xl: 'auto' });
    expect(normalizeAppShellPlacement('stack')).toEqual({ lg: 'stack', xl: 'stack' });
    expect(normalizeAppShellPlacement(onlyWide)).toEqual({ lg: 'auto', xl: 'side' });
    expect(normalizeAppShellPlacement({ lg: 'stack' })).toEqual({ lg: 'stack', xl: 'stack' });
    expect(normalizeAppShellPlacement({ lg: 'side', xl: 'auto' })).toEqual({
      lg: 'side',
      xl: 'auto',
    });
    const unrelated = { lg: 'stack', md: 'side' } as const;
    expect(() => normalizeAppShellPlacement(unrelated)).toThrow(RangeError);
  });

  test('carry the nearest defined value with no viewport access or insertion order dependency', () => {
    const style = gridLayoutStyle({ columns: { xl: 3, md: 2 }, gap: { base: 0, lg: 8 } });
    expect(style['--nv-layout-tracks-base']).toBe('repeat(1, minmax(0, 1fr))');
    expect(style['--nv-layout-tracks-lg']).toBe('repeat(2, minmax(0, 1fr))');
    expect(style['--nv-layout-tracks-2xl']).toBe('repeat(3, minmax(0, 1fr))');
    expect(style['--nv-layout-gap-md']).toBe('var(--neoverse-space-0)');
    expect(style['--nv-layout-gap-lg']).toBe('var(--neoverse-space-8)');
    expect(gridLayoutStyle({ columns: 2 })['--nv-layout-tracks-2xl']).toBe(
      'repeat(2, minmax(0, 1fr))',
    );
  });

  test('cap intrinsic tracks at the available width and use material-free defaults', () => {
    expect(gridLayoutStyle({ minColumnWidth: '24rem' })['--nv-layout-tracks-xl']).toBe(
      'repeat(auto-fit, minmax(min(100%, 24rem), 1fr))',
    );
    expect(stackLayoutStyle({ direction: { sm: 'row' } })['--nv-layout-direction-base']).toBe(
      'column',
    );
    expect(stackLayoutStyle({ direction: { sm: 'row' } })['--nv-layout-direction-xl']).toBe('row');
    expect(containerLayoutStyle({ width: 'reading', padded: false })).toEqual({
      '--nv-layout-max-width': 'var(--neoverse-layout-reading-width)',
      '--nv-layout-padding': '0px',
    });
  });

  test('reject ambiguous modes, invalid values and unrecognized breakpoints', () => {
    expect(() => gridLayoutStyle({ columns: 2, minColumnWidth: '24rem' })).toThrow(TypeError);
    expect(() => gridLayoutStyle({ columns: 1.5 })).toThrow(RangeError);
    expect(() => gridLayoutStyle({ minColumnWidth: '99rem' })).toThrow(RangeError);
    const columns = { base: 1, bogus: 2 };
    expect(() => gridLayoutStyle({ columns })).toThrow(RangeError);
  });

  test('encodes grid alignment, flow, split gaps, and stack distribution responsively', () => {
    const grid = gridLayoutStyle({
      columns: { base: 1, lg: 3 },
      gap: 4,
      rowGap: { md: 8 },
      columnGap: 2,
      align: { base: 'stretch', md: 'center' },
      justify: 'start',
      flow: 'row-dense',
    });
    expect(grid['--nv-layout-row-gap-base']).toBe('var(--neoverse-space-4)');
    expect(grid['--nv-layout-row-gap-md']).toBe('var(--neoverse-space-8)');
    expect(grid['--nv-layout-column-gap-2xl']).toBe('var(--neoverse-space-2)');
    expect(grid['--nv-layout-align-base']).toBe('stretch');
    expect(grid['--nv-layout-align-md']).toBe('center');
    expect(grid['--nv-layout-justify-lg']).toBe('start');
    expect(grid['--nv-layout-flow']).toBe('row dense');

    const stack = stackLayoutStyle({
      direction: { md: 'row' },
      align: 'center',
      justify: { base: 'start', md: 'between' },
      wrap: { base: 'wrap', lg: 'nowrap' },
    });
    expect(stack['--nv-layout-align-base']).toBe('center');
    expect(stack['--nv-layout-justify-base']).toBe('flex-start');
    expect(stack['--nv-layout-justify-md']).toBe('space-between');
    expect(stack['--nv-layout-wrap-base']).toBe('wrap');
    expect(stack['--nv-layout-wrap-lg']).toBe('nowrap');
  });

  test('encodes responsive grid item spans, starts, and self alignment without invalid values', () => {
    const item = gridItemLayoutStyle({
      colSpan: { base: 'full', md: 2, xl: 3 },
      colStart: { md: 2 },
      rowSpan: { lg: 2 },
      align: 'center',
      justify: 'end',
    });
    expect(item['--nv-layout-col-start-base']).toBe('1');
    expect(item['--nv-layout-col-end-base']).toBe('-1');
    expect(item['--nv-layout-col-start-md']).toBe('2');
    expect(item['--nv-layout-col-end-md']).toBe('span 2');
    expect(item['--nv-layout-col-end-xl']).toBe('span 3');
    expect(item['--nv-layout-row-span-base']).toBe('auto');
    expect(item['--nv-layout-row-span-lg']).toBe('span 2');
    expect(item['--nv-layout-align-base']).toBe('center');
    expect(item['--nv-layout-justify-base']).toBe('end');

    expect(() => gridItemLayoutStyle({ colSpan: 0 as never })).toThrow(RangeError);
    expect(() => gridItemLayoutStyle({ rowSpan: 13 as never })).toThrow(RangeError);
    expect(() => gridItemLayoutStyle({ colStart: 14 })).toThrow(RangeError);
  });

  test('clamps split pane sizes within declared minimums and emits complementary fr tracks', () => {
    expect(clampSplitPaneSize(50, 20, 20)).toBe(50);
    expect(clampSplitPaneSize(5, 20, 20)).toBe(20);
    expect(clampSplitPaneSize(95, 20, 25)).toBe(75);
    expect(clampSplitPaneSize(Number.NaN, 20, 20)).toBe(50);
    expect(splitPaneLayoutStyle(33.333, 15, 15)).toEqual({
      '--nv-layout-split-primary': '33.33fr',
      '--nv-layout-split-secondary': '66.67fr',
    });
    expect(() => clampSplitPaneSize(50, 60, 50)).toThrow(RangeError);
    expect(() => clampSplitPaneSize(50, -5, 15)).toThrow(RangeError);
  });
});
