import { cssVariables } from '@neoverse-ui/tokens';
import {
  type LocalizedText,
  localized,
  localizedTerm,
  tokenCopy,
} from '../../content/playground-content';

export interface ColorToken {
  label: LocalizedText;
  usage: LocalizedText;
  variable: string;
  className: string;
}

export type SemanticColorCategory = 'surface' | 'text' | 'border' | 'accent' | 'status';

export interface SemanticColorGroup {
  id: string;
  category: SemanticColorCategory;
  label: LocalizedText;
  usage: LocalizedText;
  items: ColorToken[];
}

export interface TokenGroup<T> {
  label: LocalizedText;
  items: T[];
}

export interface PrimitiveColorItem {
  step: string;
  variable: string;
  hex: string;
  ink: 'dark' | 'light' | 'auto';
}

export interface PrimitiveColorGroup {
  label: LocalizedText;
  pattern: string;
  items: PrimitiveColorItem[];
}

const color = cssVariables.color;

const primitiveHexMap = {
  neutral: {
    50: '#F4F9FC',
    100: '#EAF3F8',
    200: '#D8E7EF',
    300: '#BFD4DF',
    400: '#9AAEBB',
    500: '#6C7F90',
    600: '#536A7B',
    700: '#405467',
    800: '#263B50',
    900: '#0F172A',
    950: '#050B14',
  },
  blue: {
    50: '#F0F9FF',
    100: '#E0F2FE',
    200: '#BAE6FD',
    300: '#7DD3FC',
    400: '#38BDF8',
    500: '#0EA5E9',
    600: '#0284C7',
    700: '#0369A1',
    800: '#075985',
    900: '#0C4A6E',
    950: '#082F49',
  },
  cyan: {
    50: '#ECFEFF',
    100: '#CFFAFE',
    200: '#A5F3FC',
    300: '#67E8F9',
    400: '#22D3EE',
    500: '#06B6D4',
    600: '#0891B2',
    700: '#0E7490',
    800: '#155E75',
    900: '#164E63',
    950: '#083344',
  },
  mint: {
    50: '#ECFDF5',
    100: '#D1FAE5',
    200: '#A7F3D0',
    300: '#6EE7B7',
    400: '#3DD6A6',
    500: '#34C99A',
    600: '#20AB84',
    700: '#087F66',
    800: '#06654F',
    900: '#064E3B',
    950: '#022C22',
  },
  violet: {
    50: '#F5F3FF',
    100: '#EBE6FF',
    200: '#D7CEFF',
    300: '#B7A6FF',
    400: '#9987F5',
    500: '#7C6EE6',
    600: '#6959D6',
    700: '#5B4CC4',
    800: '#463A9E',
    900: '#342B78',
    950: '#1D1647',
  },
  red: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
    950: '#450A0A',
  },
  amber: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
    950: '#451A03',
  },
  green: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
    950: '#052E16',
  },
} as const;

const primitiveColorFamilies = [
  { id: 'neutral', label: localizedTerm('Neutral', '中性灰') },
  { id: 'blue', label: localizedTerm('Blue', '极光蓝') },
  { id: 'cyan', label: localizedTerm('Cyan', '冰青色') },
  { id: 'mint', label: localizedTerm('Mint', '薄荷绿') },
  { id: 'violet', label: localizedTerm('Violet', '极光紫') },
  { id: 'red', label: localizedTerm('Red', '警示红') },
  { id: 'amber', label: localizedTerm('Amber', '琥珀黄') },
  { id: 'green', label: localizedTerm('Green', '自然绿') },
] as const;

function shadeInk(family: keyof typeof primitiveHexMap, step: string): 'dark' | 'light' {
  const numeric = Number(step);
  if (family === 'amber') return numeric >= 600 ? 'light' : 'dark';
  if (family === 'cyan' || family === 'mint' || family === 'green') {
    return numeric >= 600 ? 'light' : 'dark';
  }
  return numeric >= 500 ? 'light' : 'dark';
}

export const primitiveColorGroups: PrimitiveColorGroup[] = [
  ...primitiveColorFamilies.map(({ id, label }) => ({
    label,
    pattern: `--neoverse-color-${id}-*`,
    items: Object.entries(color.primitive[id]).map(([step, variable]) => ({
      step,
      variable,
      hex: primitiveHexMap[id][step as unknown as keyof (typeof primitiveHexMap)[typeof id]],
      ink: shadeInk(id, step),
    })),
  })),
  {
    label: localizedTerm('Utility', '通用色'),
    pattern: '--neoverse-color-*',
    items: [
      { step: 'white', variable: color.primitive.white, hex: '#FFFFFF', ink: 'dark' },
      { step: 'black', variable: color.primitive.black, hex: '#000000', ink: 'light' },
      {
        step: 'transparent',
        variable: color.primitive.transparent,
        hex: 'transparent',
        ink: 'auto',
      },
    ],
  },
];

export const semanticColorGroups: SemanticColorGroup[] = [
  {
    id: 'surface',
    category: 'surface',
    label: tokenCopy.colorGroups.surface,
    usage: localized(
      'Background planes for pages, nested areas, cards, glass plates, and overlays.',
      '用于页面底板、次级区域、卡片、极光玻璃载体与弹窗浮层背景。',
    ),
    items: [
      {
        label: tokenCopy.colors.canvas,
        usage: localized('Root page backdrop', '根页面画布底色'),
        variable: color.surface.canvas,
        className: 'bg-surface-canvas',
      },
      {
        label: tokenCopy.colors.subtle,
        usage: localized('Recessed or grouped areas', '次级分组与柔和容器'),
        variable: color.surface.subtle,
        className: 'bg-surface-subtle',
      },
      {
        label: tokenCopy.colors.raised,
        usage: localized('Cards & elevated panels', '卡片与抬升面板'),
        variable: color.surface.raised,
        className: 'bg-surface-raised',
      },
      {
        label: tokenCopy.colors.glass,
        usage: localized('Translucent glass plates', '半透明极光玻璃基底'),
        variable: color.surface.glass,
        className: 'bg-surface-glass',
      },
      {
        label: tokenCopy.colors.overlay,
        usage: localized('Dialogs, menus & popovers', '弹窗、菜单与浮层'),
        variable: color.surface.overlay,
        className: 'bg-surface-overlay',
      },
    ],
  },
  {
    id: 'text',
    category: 'text',
    label: tokenCopy.colorGroups.text,
    usage: localized(
      'Reading hierarchy from primary headings down to captions and inverse labels.',
      '控制主标题、正文、辅助说明、禁用态与反白标签的可读层级。',
    ),
    items: [
      {
        label: tokenCopy.colors.primary,
        usage: localized('Headings & key copy', '标题与核心正文'),
        variable: color.text.primary,
        className: 'text-primary',
      },
      {
        label: tokenCopy.colors.secondary,
        usage: localized('Descriptions & labels', '次级正文与说明'),
        variable: color.text.secondary,
        className: 'text-secondary',
      },
      {
        label: tokenCopy.colors.muted,
        usage: localized('Placeholders & metadata', '占位符与弱化元信息'),
        variable: color.text.muted,
        className: 'text-muted',
      },
      {
        label: tokenCopy.colors.disabled,
        usage: localized('Inactive controls', '禁用控件文字'),
        variable: color.text.disabled,
        className: 'text-disabled',
      },
      {
        label: tokenCopy.colors.inverse,
        usage: localized('Opposite-theme surfaces', '反色背景上的文字'),
        variable: color.text.inverse,
        className: 'text-inverse',
      },
      {
        label: tokenCopy.colors.onAccent,
        usage: localized('Labels over accent fills', '强调色底上的高对比字'),
        variable: color.text.onAccent,
        className: 'text-on-accent',
      },
    ],
  },
  {
    id: 'border',
    category: 'border',
    label: tokenCopy.colorGroups.border,
    usage: localized(
      'Hairlines, dividers, card outlines, and interactive focus/hover edges.',
      '用于分隔线、卡片边框、表单轮廓以及交互态高亮边线。',
    ),
    items: [
      {
        label: tokenCopy.colors.subtle,
        usage: localized('Section dividers & grids', '内部分割线与表格细线'),
        variable: color.border.subtle,
        className: 'border-subtle',
      },
      {
        label: tokenCopy.colors.default,
        usage: localized('Standard component outlines', '标准控件与面板轮廓'),
        variable: color.border.default,
        className: 'border-default',
      },
      {
        label: tokenCopy.colors.strong,
        usage: localized('High-contrast separators', '强调分隔与高对比边线'),
        variable: color.border.strong,
        className: 'border-strong',
      },
      {
        label: tokenCopy.colors.interactive,
        usage: localized('Active & hover borders', '激活与悬停交互边框'),
        variable: color.border.interactive,
        className: 'border-interactive',
      },
    ],
  },
  {
    id: 'accent',
    category: 'accent',
    label: tokenCopy.colorGroups.accent,
    usage: localized(
      'Brand azure, secondary mint, tertiary violet, and soft tinted highlights.',
      '品牌极光蓝、次级薄荷绿、第三极光紫及选中态柔和底色。',
    ),
    items: [
      {
        label: tokenCopy.colors.primary,
        usage: localized('Primary brand & links', '主品牌强调与链接'),
        variable: color.accent.primary,
        className: 'bg-accent-primary',
      },
      {
        label: tokenCopy.colors.primaryForeground,
        usage: localized('Ink on primary accent', '主强调色上的前景字'),
        variable: color.accent.primaryForeground,
        className: 'text-accent-primary-foreground',
      },
      {
        label: tokenCopy.colors.secondary,
        usage: localized('Mint highlights & active cues', '薄荷点缀与辅助标识'),
        variable: color.accent.secondary,
        className: 'bg-accent-secondary',
      },
      {
        label: tokenCopy.colors.secondaryForeground,
        usage: localized('Ink on secondary accent', '次强调色上的前景字'),
        variable: color.accent.secondaryForeground,
        className: 'text-accent-secondary-foreground',
      },
      {
        label: tokenCopy.colors.tertiary,
        usage: localized('Violet callouts & tags', '极光紫重要标注与标签'),
        variable: color.accent.tertiary,
        className: 'bg-accent-tertiary',
      },
      {
        label: tokenCopy.colors.tertiaryForeground,
        usage: localized('Ink on violet accent', '极光紫上的前景字'),
        variable: color.accent.tertiaryForeground,
        className: 'text-accent-tertiary-foreground',
      },
      {
        label: tokenCopy.colors.soft,
        usage: localized('Selected pills & soft washes', '选中态轻底色与高亮区'),
        variable: color.accent.soft,
        className: 'bg-accent-soft',
      },
    ],
  },
  {
    id: 'action',
    category: 'accent',
    label: tokenCopy.colorGroups.action,
    usage: localized(
      'Interactive button states across rest, hover, press, and disabled.',
      '专用于主操作按钮的静息、悬停、按压与禁用状态色板。',
    ),
    items: [
      {
        label: tokenCopy.colors.primary,
        usage: localized('Primary CTA fill', '主按钮默认填充'),
        variable: color.action.primary,
        className: 'bg-action-primary',
      },
      {
        label: tokenCopy.colors.primaryHover,
        usage: localized('Primary hover state', '主按钮悬停态'),
        variable: color.action.primaryHover,
        className: 'hover:bg-action-primary-hover',
      },
      {
        label: tokenCopy.colors.primaryActive,
        usage: localized('Primary pressed state', '主按钮按压态'),
        variable: color.action.primaryActive,
        className: 'active:bg-action-primary-active',
      },
      {
        label: tokenCopy.colors.primaryForeground,
        usage: localized('Primary button text', '主按钮文字色'),
        variable: color.action.primaryForeground,
        className: 'text-action-primary-foreground',
      },
      {
        label: tokenCopy.colors.disabled,
        usage: localized('Disabled control fill', '禁用按钮背景'),
        variable: color.action.disabled,
        className: 'bg-action-disabled',
      },
      {
        label: tokenCopy.colors.disabledForeground,
        usage: localized('Disabled control text', '禁用按钮文字'),
        variable: color.action.disabledForeground,
        className: 'text-action-disabled-foreground',
      },
    ],
  },
  {
    id: 'status',
    category: 'status',
    label: tokenCopy.colorGroups.status,
    usage: localized(
      'Semantic feedback for badges, notices, callouts, indicators, and validation.',
      '用于徽章、通知条、提示块、状态指示灯与表单校验反馈。',
    ),
    items: [
      {
        label: tokenCopy.colors.info,
        usage: localized('Info badge & notice fill', '信息提示与说明底色'),
        variable: color.status.info,
        className: 'bg-status-info',
      },
      {
        label: tokenCopy.colors.infoForeground,
        usage: localized('Info text & icon', '信息提示前景字'),
        variable: color.status.infoForeground,
        className: 'text-status-info-foreground',
      },
      {
        label: tokenCopy.colors.success,
        usage: localized('Success badge & positive state', '成功状态与完成标识'),
        variable: color.status.success,
        className: 'bg-status-success',
      },
      {
        label: tokenCopy.colors.successForeground,
        usage: localized('Success text & icon', '成功状态前景字'),
        variable: color.status.successForeground,
        className: 'text-status-success-foreground',
      },
      {
        label: tokenCopy.colors.warning,
        usage: localized('Warning notice & caution fill', '警告与注意事项底色'),
        variable: color.status.warning,
        className: 'bg-status-warning',
      },
      {
        label: tokenCopy.colors.warningForeground,
        usage: localized('Warning text & icon', '警告状态前景字'),
        variable: color.status.warningForeground,
        className: 'text-status-warning-foreground',
      },
      {
        label: tokenCopy.colors.danger,
        usage: localized('Error validation & destructive CTA', '错误校验与危险操作底色'),
        variable: color.status.danger,
        className: 'bg-status-danger',
      },
      {
        label: tokenCopy.colors.dangerForeground,
        usage: localized('Danger text & icon', '危险状态前景字'),
        variable: color.status.dangerForeground,
        className: 'text-status-danger-foreground',
      },
    ],
  },
  {
    id: 'focus-overlay',
    category: 'status',
    label: tokenCopy.colorGroups.focusOverlay,
    usage: localized(
      'Keyboard focus ring outline and modal dialog / drawer backdrop scrim.',
      '用于键盘可访问性焦点环以及模态弹窗、抽屉的底层遮罩。',
    ),
    items: [
      {
        label: tokenCopy.colors.focusRing,
        usage: localized('Focus-visible ring outline', '键盘焦点可见外环'),
        variable: color.focus.ring,
        className: 'ring-focus',
      },
      {
        label: tokenCopy.colors.scrim,
        usage: localized('Dialog & drawer backdrop dim', '弹窗与抽屉背景压暗遮罩'),
        variable: color.overlay.scrim,
        className: 'bg-scrim',
      },
    ],
  },
];
