import { type SpaceToken, spaceCssVariables } from '../foundation/space.js';
import {
  type LayoutBreakpoint,
  type LayoutContainerToken,
  layoutBreakpoints,
  layoutCssVariables,
} from './layout.js';

export type ResponsiveValue<T> = T | Readonly<Partial<Record<'base' | LayoutBreakpoint, T>>>;
export type LayoutElement =
  | 'div'
  | 'section'
  | 'main'
  | 'aside'
  | 'article'
  | 'header'
  | 'footer'
  | 'nav'
  | 'ul'
  | 'ol';
export type LayoutDirection = 'row' | 'column';
export type LayoutResponsiveTarget = 'viewport' | 'container';
export type LayoutWidth = LayoutContainerToken | 'reading' | 'wide' | 'full';
export type AppShellPlacementMode = 'auto' | 'stack' | 'side';
export type AppShellPlacementBreakpoint = 'lg' | 'xl';
export type AppShellPlacement =
  | AppShellPlacementMode
  | Readonly<Partial<Record<AppShellPlacementBreakpoint, AppShellPlacementMode>>>;

const steps = ['base', ...Object.keys(layoutBreakpoints)];
type LayoutStyle = Record<`--nv-layout-${string}`, string>;

function responsive<T extends string | number>(
  key: string,
  input: ResponsiveValue<T> | undefined,
  fallback: T,
  encode: (value: T) => string,
): LayoutStyle {
  const style: LayoutStyle = {};
  const map = input !== null && typeof input === 'object' ? input : undefined;
  if (map && Object.keys(map).some((name) => !steps.includes(name)))
    throw new RangeError(`Unknown layout breakpoint for ${key}.`);
  let next = encode(typeof input === 'string' || typeof input === 'number' ? input : fallback);
  for (const step of steps) {
    const value = map && Object.hasOwn(map, step) ? map[step as keyof typeof map] : undefined;
    if (value !== undefined) next = encode(value);
    style[`--nv-layout-${key}-${step}`] = next;
  }
  return style;
}

function gapVariable(value: SpaceToken): string {
  if (typeof value !== 'number' || !Object.hasOwn(spaceCssVariables, value))
    throw new RangeError('Layout gap must be a space token from 0 through 32.');
  return `var(${spaceCssVariables[value]})`;
}

export function normalizeAppShellPlacement(
  placement: AppShellPlacement = 'auto',
): Readonly<Record<AppShellPlacementBreakpoint, AppShellPlacementMode>> {
  const validate = (value: unknown): AppShellPlacementMode => {
    if (value !== 'auto' && value !== 'stack' && value !== 'side')
      throw new RangeError('Unknown application shell placement.');
    return value;
  };
  if (typeof placement === 'string') {
    const mode = validate(placement);
    return { lg: mode, xl: mode };
  }
  if (
    placement === null ||
    typeof placement !== 'object' ||
    Array.isArray(placement) ||
    Object.keys(placement).some((key) => key !== 'lg' && key !== 'xl')
  )
    throw new RangeError('Application shell placement only accepts lg and xl breakpoints.');
  const lg = validate(placement.lg === undefined ? 'auto' : placement.lg);
  const xl = validate(placement.xl === undefined ? lg : placement.xl);
  return { lg, xl };
}

export function appShellLayoutStyle(gap: SpaceToken = 4): LayoutStyle {
  return { '--nv-layout-shell-gap': gapVariable(gap) };
}

export function gridLayoutStyle(options: {
  columns?: ResponsiveValue<number> | undefined;
  minColumnWidth?: `${number}rem` | undefined;
  gap?: ResponsiveValue<SpaceToken> | undefined;
}): LayoutStyle {
  const { columns, minColumnWidth, gap } = options;
  if (columns !== undefined && minColumnWidth !== undefined)
    throw new TypeError('Choose either columns or minColumnWidth for UiGrid.');
  const gaps = responsive('gap', gap, 4, gapVariable);
  if (minColumnWidth !== undefined) {
    if (typeof minColumnWidth !== 'string' || !/^\d+(?:\.\d+)?rem$/.test(minColumnWidth))
      throw new RangeError('minColumnWidth must be a positive rem length.');
    const rem = Number(minColumnWidth.slice(0, -3));
    if (!(rem > 0 && rem <= 80)) throw new RangeError('minColumnWidth must be at most 80rem.');
    const track = `repeat(auto-fit, minmax(min(100%, ${rem}rem), 1fr))`;
    return { ...gaps, ...responsive('tracks', undefined, track, (value) => value) };
  }
  return {
    ...gaps,
    ...responsive('tracks', columns, 1, (value) => {
      if (!Number.isInteger(value) || value < 1 || value > 12)
        throw new RangeError('Grid columns must be an integer from 1 through 12.');
      return `repeat(${value}, minmax(0, 1fr))`;
    }),
  };
}

export function stackLayoutStyle({
  direction,
  gap,
}: {
  direction?: ResponsiveValue<LayoutDirection> | undefined;
  gap?: ResponsiveValue<SpaceToken> | undefined;
}): LayoutStyle {
  return {
    ...responsive('gap', gap, 4, gapVariable),
    ...responsive('direction', direction, 'column', (value) => {
      if (value !== 'row' && value !== 'column') throw new RangeError('Unknown stack direction.');
      return value;
    }),
  };
}

const widthValues = {
  ...layoutCssVariables.container,
  reading: layoutCssVariables.reading.width,
  wide: layoutCssVariables.reading.wideWidth,
};
export function containerLayoutStyle({
  width = 'lg',
  padded = true,
}: {
  width?: LayoutWidth | undefined;
  padded?: boolean | undefined;
}): LayoutStyle {
  if (width !== 'full' && !Object.hasOwn(widthValues, width))
    throw new RangeError('Unknown container width.');
  return {
    '--nv-layout-max-width': width === 'full' ? 'none' : `var(${widthValues[width]})`,
    '--nv-layout-padding': padded ? `var(${layoutCssVariables.gutter.inline})` : '0px',
  };
}
