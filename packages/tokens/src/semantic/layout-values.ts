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
export type LayoutAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type LayoutJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
export type LayoutGridJustify = 'start' | 'center' | 'end' | 'stretch';
export type LayoutWrap = 'nowrap' | 'wrap' | 'wrap-reverse';
export type LayoutGridFlow = 'row' | 'column' | 'row-dense' | 'column-dense';
export type GridSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 'full';
export type GridRowSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 'auto';
export type LayoutResponsiveTarget = 'viewport' | 'container';
export type LayoutWidth = LayoutContainerToken | 'reading' | 'wide' | 'full';
export type AppShellPlacementMode = 'auto' | 'stack' | 'side';
export type AppShellPlacementBreakpoint = 'lg' | 'xl';
export type AppShellPlacement =
  | AppShellPlacementMode
  | Readonly<Partial<Record<AppShellPlacementBreakpoint, AppShellPlacementMode>>>;

const steps = ['base', ...Object.keys(layoutBreakpoints)];
type LayoutStyle = Record<`--nv-layout-${string}`, string>;

const alignValues: Record<LayoutAlign, string> = {
  start: 'start',
  center: 'center',
  end: 'end',
  stretch: 'stretch',
  baseline: 'baseline',
};

const flexAlignValues: Record<LayoutAlign, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

const justifyValues: Record<LayoutJustify, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

const gridJustifyValues: Record<LayoutGridJustify, string> = {
  start: 'start',
  center: 'center',
  end: 'end',
  stretch: 'stretch',
};

const wrapValues: Record<LayoutWrap, string> = {
  nowrap: 'nowrap',
  wrap: 'wrap',
  'wrap-reverse': 'wrap-reverse',
};

const gridFlowValues: Record<LayoutGridFlow, string> = {
  row: 'row',
  column: 'column',
  'row-dense': 'row dense',
  'column-dense': 'column dense',
};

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

function lookup<T extends string>(map: Record<T, string>, value: T, label: string): string {
  if (typeof value !== 'string' || !Object.hasOwn(map, value))
    throw new RangeError(`Unknown layout ${label}.`);
  return map[value];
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
  rowGap?: ResponsiveValue<SpaceToken> | undefined;
  columnGap?: ResponsiveValue<SpaceToken> | undefined;
  align?: ResponsiveValue<LayoutAlign> | undefined;
  justify?: ResponsiveValue<LayoutGridJustify> | undefined;
  flow?: LayoutGridFlow | undefined;
}): LayoutStyle {
  const { columns, minColumnWidth, gap, rowGap, columnGap, align, justify, flow } = options;
  if (columns !== undefined && minColumnWidth !== undefined)
    throw new TypeError('Choose either columns or minColumnWidth for UiGrid.');
  const style: LayoutStyle = {
    ...responsive('gap', gap, 4, gapVariable),
    ...(rowGap === undefined ? {} : responsive('row-gap', rowGap, 4, gapVariable)),
    ...(columnGap === undefined ? {} : responsive('column-gap', columnGap, 4, gapVariable)),
    ...(align === undefined
      ? {}
      : responsive('align', align, 'stretch', (value) => lookup(alignValues, value, 'align'))),
    ...(justify === undefined
      ? {}
      : responsive('justify', justify, 'stretch', (value) =>
          lookup(gridJustifyValues, value, 'justify'),
        )),
    ...(flow === undefined ? {} : { '--nv-layout-flow': lookup(gridFlowValues, flow, 'flow') }),
  };
  if (minColumnWidth !== undefined) {
    if (typeof minColumnWidth !== 'string' || !/^\d+(?:\.\d+)?rem$/.test(minColumnWidth))
      throw new RangeError('minColumnWidth must be a positive rem length.');
    const rem = Number(minColumnWidth.slice(0, -3));
    if (!(rem > 0 && rem <= 80)) throw new RangeError('minColumnWidth must be at most 80rem.');
    const track = `repeat(auto-fit, minmax(min(100%, ${rem}rem), 1fr))`;
    return { ...style, ...responsive('tracks', undefined, track, (value) => value) };
  }
  return {
    ...style,
    ...responsive('tracks', columns, 1, (value) => {
      if (!Number.isInteger(value) || value < 1 || value > 12)
        throw new RangeError('Grid columns must be an integer from 1 through 12.');
      return `repeat(${value}, minmax(0, 1fr))`;
    }),
  };
}

export function gridItemLayoutStyle(options: {
  colSpan?: ResponsiveValue<GridSpan> | undefined;
  rowSpan?: ResponsiveValue<GridRowSpan> | undefined;
  colStart?: ResponsiveValue<number | 'auto'> | undefined;
  align?: ResponsiveValue<LayoutAlign> | undefined;
  justify?: ResponsiveValue<LayoutGridJustify> | undefined;
}): LayoutStyle {
  const { colSpan, rowSpan, colStart, align, justify } = options;
  const style: LayoutStyle = {};
  if (colSpan !== undefined || colStart !== undefined) {
    const startMap = colStart !== null && typeof colStart === 'object' ? colStart : undefined;
    const spanMap = colSpan !== null && typeof colSpan === 'object' ? colSpan : undefined;
    if (startMap && Object.keys(startMap).some((name) => !steps.includes(name)))
      throw new RangeError('Unknown layout breakpoint for colStart.');
    if (spanMap && Object.keys(spanMap).some((name) => !steps.includes(name)))
      throw new RangeError('Unknown layout breakpoint for colSpan.');
    let currentStart: number | 'auto' =
      typeof colStart === 'number' || colStart === 'auto' ? colStart : 'auto';
    let currentSpan: GridSpan | undefined =
      typeof colSpan === 'number' || colSpan === 'full' ? colSpan : undefined;
    for (const step of steps) {
      const nextStart =
        startMap && Object.hasOwn(startMap, step)
          ? startMap[step as keyof typeof startMap]
          : undefined;
      const nextSpan =
        spanMap && Object.hasOwn(spanMap, step) ? spanMap[step as keyof typeof spanMap] : undefined;
      if (nextStart !== undefined) currentStart = nextStart;
      if (nextSpan !== undefined) currentSpan = nextSpan;
      if (
        currentStart !== 'auto' &&
        (!Number.isInteger(currentStart) || currentStart < 1 || currentStart > 13)
      )
        throw new RangeError('Grid colStart must be an integer from 1 through 13 or auto.');
      if (
        currentSpan !== undefined &&
        currentSpan !== 'full' &&
        (!Number.isInteger(currentSpan) || currentSpan < 1 || currentSpan > 12)
      )
        throw new RangeError('Grid colSpan must be an integer from 1 through 12 or full.');
      if (currentSpan === 'full') {
        style[`--nv-layout-col-start-${step}`] = '1';
        style[`--nv-layout-col-end-${step}`] = '-1';
      } else {
        style[`--nv-layout-col-start-${step}`] =
          currentStart === 'auto' ? 'auto' : String(currentStart);
        style[`--nv-layout-col-end-${step}`] =
          currentSpan === undefined ? 'auto' : `span ${currentSpan}`;
      }
    }
  }
  if (rowSpan !== undefined) {
    Object.assign(
      style,
      responsive('row-span', rowSpan, 'auto', (value) => {
        if (value === 'auto') return 'auto';
        if (!Number.isInteger(value) || value < 1 || value > 12)
          throw new RangeError('Grid rowSpan must be an integer from 1 through 12 or auto.');
        return `span ${value}`;
      }),
    );
  }
  if (align !== undefined) {
    Object.assign(
      style,
      responsive('align', align, 'stretch', (value) => lookup(alignValues, value, 'align')),
    );
  }
  if (justify !== undefined) {
    Object.assign(
      style,
      responsive('justify', justify, 'stretch', (value) =>
        lookup(gridJustifyValues, value, 'justify'),
      ),
    );
  }
  return style;
}

export function stackLayoutStyle({
  direction,
  gap,
  align,
  justify,
  wrap,
}: {
  direction?: ResponsiveValue<LayoutDirection> | undefined;
  gap?: ResponsiveValue<SpaceToken> | undefined;
  align?: ResponsiveValue<LayoutAlign> | undefined;
  justify?: ResponsiveValue<LayoutJustify> | undefined;
  wrap?: ResponsiveValue<LayoutWrap> | undefined;
}): LayoutStyle {
  return {
    ...responsive('gap', gap, 4, gapVariable),
    ...responsive('direction', direction, 'column', (value) => {
      if (value !== 'row' && value !== 'column') throw new RangeError('Unknown stack direction.');
      return value;
    }),
    ...(align === undefined
      ? {}
      : responsive('align', align, 'stretch', (value) => lookup(flexAlignValues, value, 'align'))),
    ...(justify === undefined
      ? {}
      : responsive('justify', justify, 'start', (value) =>
          lookup(justifyValues, value, 'justify'),
        )),
    ...(wrap === undefined
      ? {}
      : responsive('wrap', wrap, 'nowrap', (value) => lookup(wrapValues, value, 'wrap'))),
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
