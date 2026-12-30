import { presenceVariants } from '@neoverse-ui/motion';
import {
  buttonVariantOptions,
  glassOptions,
  shapeOptions,
  sizeOptions,
  statusVariantOptions,
  surfaceOptions,
  surfaceScaleOptions,
  validationOptions,
} from '../specimens/shared';

function choices(options: readonly { value: string }[]) {
  return options.map(({ value }) => value);
}

interface Selection {
  value: string;
  choices: readonly string[];
}

function select(value: string, choices: readonly string[]): Selection {
  return { value, choices };
}

const sizes = choices(sizeOptions);
const size = select('md', sizes);
const status = select('neutral', choices(statusVariantOptions));
const action = {
  variant: select('primary', choices(buttonVariantOptions)),
  size,
  disabled: false,
  stretch: false,
  surface: select('auto', choices(glassOptions)),
};
const button = { ...action, loading: false };
const form = { disabled: false, validation: select('none', choices(validationOptions)) };
const responsiveTo = select('viewport', ['viewport', 'container']);
const surfaces = choices(surfaceOptions);

/** Offer optional controls without supplying defaults to the running component */
export const fieldOptions: Readonly<Record<string, Record<string, boolean | string | Selection>>> =
  {
    UiButton: button,
    UiIconButton: button,
    UiAction: action,
    UiControlSurface: { scale: select('md', choices(surfaceScaleOptions)) },
    UiSurface: { surface: select('none', surfaces) },
    UiCard: { surface: select('auto', surfaces) },
    UiAppShell: { stickyHeader: false, responsiveTo },
    UiGridItem: {
      align: select('stretch', ['start', 'center', 'end', 'stretch', 'baseline']),
      responsiveTo,
    },
    UiGrid: { responsiveTo },
    UiStack: { responsiveTo },
    UiContainer: {
      width: select('lg', ['sm', 'md', 'lg', 'xl', '2xl', 'reading', 'wide', 'full']),
      padded: true,
      queryScope: false,
    },
    UiScrollbar: { orientation: select('vertical', ['vertical', 'horizontal', 'both']) },
    UiCollapse: { animate: true },
    UiPresence: { variant: select('fade', presenceVariants) },
    UiReveal: { variant: select('rise', presenceVariants), disabled: false },
    UiDetailList: {
      variant: select('rows', ['rows', 'grid']),
      align: select('baseline', ['baseline', 'center']),
      inset: false,
    },
    UiProse: { measure: select('reading', ['reading', 'wide', 'none']) },
    UiBreadcrumb: { separator: '›' },
    UiNavigationItem: { size, active: false, compact: false, disabled: false },
    UiTabs: {
      variant: select('standard', ['standard', 'underline', 'pill', 'card']),
      stretch: false,
    },
    UiSegmentedControl: {
      shape: select('pill', choices(shapeOptions)),
      variant: select('text', ['text', 'icon', 'icon-label', 'language']),
      stretch: false,
      disabled: false,
    },
    UiInput: form,
    UiCheckbox: form,
    UiSwitch: form,
    UiTerminalSurface: {
      titlebar: select('default', ['default', 'auto', 'macos', 'windows', 'linux']),
    },
    UiTerminalLine: { tone: select('normal', ['normal', 'muted', 'success', 'error']) },
    UiTerminalEcho: { error: false },
    UiTooltipSurface: { variant: select('neutral', ['neutral', 'accent']) },
    UiDialog: { size },
    UiDrawer: { side: select('left', ['left', 'right']) },
    UiAvatar: { size, shape: select('rounded', ['circle', 'rounded']) },
    UiBadge: { variant: status, size: select('sm', sizes) },
    UiTag: { variant: status, size, disabled: false },
    UiNotice: { variant: status },
    UiToast: { variant: status },
    UiStatusIndicator: { status, size: select('sm', ['sm', 'md']), pulse: false, loading: false },
    UiSpinner: { variant: select('ring', ['ring', 'dots', 'bars', 'ripple', 'orbit']), size },
    UiProgress: { variant: select('linear', ['linear', 'circular']), size, indeterminate: false },
    UiDivider: {
      variant: select('solid', ['solid', 'dashed', 'dotted', 'strong', 'double', 'fade', 'dots']),
      align: select('center', ['start', 'center', 'end']),
    },
    UiSkeleton: {
      variant: select('text', ['text', 'title', 'avatar', 'circle', 'rect']),
      effect: select('shimmer', ['shimmer', 'pulse', 'none']),
    },
    UiTable: { striped: true, hoverable: true },
    UiCodeBlock: { appearance: select('inline', ['inline', 'stacked']) },
  };
