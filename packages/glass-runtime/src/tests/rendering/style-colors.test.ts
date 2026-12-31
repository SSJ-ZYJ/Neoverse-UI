import { describe, expect, it } from 'vitest';
import { parseColor } from '../../style-colors';

describe('glass shader color parsing', () => {
  it('premultiplies hex alpha for shader color uniforms', () => {
    expect(parseColor('#ff000080')).toEqual([128 / 255, 0, 0]);
    expect(parseColor('#0f08')).toEqual([0, (255 / 255) * (136 / 255), 0]);
  });

  it('preserves opacity and percentage channels of computed RGB values', () => {
    expect(parseColor('rgb(100% 0% 0% / 50%)')).toEqual([0.5, 0, 0]);
    expect(parseColor('rgba(0, 0, 255, 0.25)')).toEqual([0, 0, 0.25]);
  });

  it('accepts normalized CSS sRGB color values', () => {
    expect(parseColor('color(srgb 1 0.5 0 / 0.5)')).toEqual([0.5, 0.25, 0]);
  });

  it('converts HSL angles and legacy comma syntax into premultiplied sRGB', () => {
    expect(parseColor('hsl(0.5turn 100% 50% / 25%)')).toEqual([0, 0.25, 0.25]);
    expect(parseColor('hsla(-120, 100%, 50%, 0.75)')).toEqual([0, 0, 0.75]);
  });

  it('converts chromatic OKLCH and Display P3 before applying alpha', () => {
    // CSS Color 4 equivalents of sRGB red, and P3 orange outside the sRGB gamut.
    const red = parseColor('oklch(62.7955% 0.257683 29.2339 / 40%)');
    expect(red?.[0]).toBeCloseTo(0.4, 4);
    expect(red?.[1]).toBeCloseTo(0, 4);
    expect(red?.[2]).toBeCloseTo(0, 4);
    const orange = parseColor('color(display-p3 1 0.5 0 / 0.5)');
    expect(orange?.[0]).toBe(0.5);
    expect(orange?.[1]).toBeCloseTo(0.2313, 4);
    expect(orange?.[2]).toBe(0);
  });

  it('rejects unsupported or incomplete colors rather than guessing', () => {
    expect(parseColor('var(--color)')).toBeUndefined();
    expect(parseColor('rgb(255, 0)')).toBeUndefined();
    expect(parseColor('rgb(255 0 0 / invalid)')).toBeUndefined();
    expect(parseColor('rgb(255, 0%, 0)')).toBeUndefined();
    expect(parseColor('hsl(0 0% 50% / 0.5 1)')).toBeUndefined();
    expect(parseColor('oklch(50% 0 10..5)')).toBeUndefined();
    expect(parseColor('color(display-p3 1 0)')).toBeUndefined();
    expect(parseColor('#1234567')).toBeUndefined();
    expect(parseColor('')).toBeUndefined();
  });
});
