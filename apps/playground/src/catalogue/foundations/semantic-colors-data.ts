import { cssVariables } from '@neoverse-ui/tokens';
import { type LocalizedText, localized, tokenCopy } from '../../content/playground-content';

interface ColorToken {
  label: LocalizedText;
  usage: LocalizedText;
  variable: string;
  className: string;
}

export type SemanticColorCategory = 'surface' | 'text' | 'border' | 'accent' | 'status';

interface SemanticColorGroup {
  id: string;
  category: SemanticColorCategory;
  label: LocalizedText;
  usage: LocalizedText;
  items: ColorToken[];
}

const color = cssVariables.color;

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
