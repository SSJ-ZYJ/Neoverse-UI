import { describe, expect, test } from 'bun:test';
import {
  containerLayoutStyle,
  gridLayoutStyle,
  stackLayoutStyle,
} from '../semantic/layout-values.js';

describe('responsive layout values', () => {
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
});
