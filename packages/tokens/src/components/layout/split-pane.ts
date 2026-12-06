export type SplitPaneOrientation = 'horizontal' | 'vertical';

export const splitPaneCssVariables = {
  handleSize: '--neoverse-split-pane-handle-size',
  lineSize: '--neoverse-split-pane-line-size',
  gripLength: '--neoverse-split-pane-grip-length',
  gripThickness: '--neoverse-split-pane-grip-thickness',
  lineColor: '--neoverse-split-pane-line-color',
  gripColor: '--neoverse-split-pane-grip-color',
  gripHoverColor: '--neoverse-split-pane-grip-hover-color',
  gripActiveColor: '--neoverse-split-pane-grip-active-color',
  handleHoverBackground: '--neoverse-split-pane-handle-hover-background',
} as const;

export type SplitPaneToken = keyof typeof splitPaneCssVariables;

export function clampSplitPaneSize(size: number, minPrimary = 15, minSecondary = 15): number {
  if (!Number.isFinite(minPrimary) || !Number.isFinite(minSecondary))
    throw new RangeError('Split pane minimums must be finite numbers.');
  if (minPrimary < 0 || minSecondary < 0 || minPrimary + minSecondary > 100)
    throw new RangeError('Split pane minimums must be non-negative and total at most 100.');
  const fallback = (minPrimary + (100 - minSecondary)) / 2;
  const target = Number.isFinite(size) ? size : fallback;
  const clamped = Math.min(100 - minSecondary, Math.max(minPrimary, target));
  return Math.round(clamped * 100) / 100;
}

export function splitPaneLayoutStyle(
  size: number,
  minPrimary = 15,
  minSecondary = 15,
): Record<'--nv-layout-split-primary' | '--nv-layout-split-secondary', string> {
  const primary = clampSplitPaneSize(size, minPrimary, minSecondary);
  const secondary = Math.round((100 - primary) * 100) / 100;
  return {
    '--nv-layout-split-primary': `${primary}fr`,
    '--nv-layout-split-secondary': `${secondary}fr`,
  };
}
