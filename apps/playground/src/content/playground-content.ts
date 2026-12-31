import { compositionModuleCopy } from './composition-scenes-copy.ts';
import { controlsModuleCopy } from './controls-copy.ts';
import { foundationsModuleCopy } from './foundations-copy.ts';
import { type Locale, localized } from './locale.ts';
import { tokenCopy, workspaceModuleCopy } from './workspace-copy.ts';

export {
  catalogueSecondary,
  formatLocalized,
  isLocale,
  type Locale,
  type LocalizedText,
  localize,
  localized,
  localizedTerm,
} from './locale.ts';

/** Tabs appearance choices shared by the Inspector and both adapter galleries */
export const tabsVariantOptions = [
  { value: 'standard', label: localized('Standard', '标准') },
  { value: 'underline', label: localized('Underline', '下划线') },
  { value: 'pill', label: localized('Pill', '胶囊') },
  { value: 'card', label: localized('Card', '卡片式') },
] as const;

export const memberTabs = [
  { value: 'overview', label: localized('Overview', '概览'), disabled: false },
  { value: 'disabled', label: localized('Disabled', '未启用'), disabled: true },
  { value: 'activity', label: localized('Activity', '动态'), disabled: false },
] as const;

function localizeMemberTabs(locale: Locale) {
  return memberTabs.map(({ label, ...option }) => ({ ...option, label: label[locale] }));
}

export const memberTabOptions = {
  en: localizeMemberTabs('en'),
  zh: localizeMemberTabs('zh'),
};

const activityScopes = [
  { value: 'all', label: localized('All', '全部活动'), count: 12 },
  { value: 'upcoming', label: localized('Upcoming', '近期活动'), count: 3 },
  { value: 'ongoing', label: localized('Ongoing', '正在进行'), count: 2 },
  { value: 'past', label: localized('Past', '历史活动'), count: 7 },
];

/** Build the same localized, externally labelled results example in both galleries */
export function activityTabOptions(locale: Locale, panelId: string) {
  return activityScopes.map(({ value, label, count }) => ({
    value,
    label: label[locale],
    id: `${panelId}-${value}`,
    summary: locale === 'zh' ? `${count} 场活动` : `${count} activities`,
  }));
}

const packages = [
  { name: '@neoverse-ui/vue', runtime: 'Vue 3.5+', builds: 25 },
  { name: '@neoverse-ui/react', runtime: 'React 19', builds: 50 },
  { name: '@neoverse-ui/tailwind', runtime: 'Tailwind CSS 4', builds: 1 },
] as const;

/** Show one package per page, optionally expanding its build history */
export function packageBatch(locale: Locale, page: number, longTable: boolean) {
  const item = packages[page - 1];
  if (!item) throw new RangeError(`Unknown package page: ${page}`);
  return {
    runtime: item.runtime,
    names: longTable
      ? Array.from({ length: item.builds }, (_, index) => `${item.name} #${index + 1}`)
      : [item.name],
    title: localized('Package compatibility', '包兼容性')[locale],
    packageLabel: localized('Package', '包')[locale],
    runtimeLabel: localized('Runtime', '运行时')[locale],
    statusLabel: localized('Status', '状态')[locale],
    ready: localized('Ready', '可用')[locale],
    actionLabel: localized('Columns', '列')[locale],
    toggle: localized('Toggle runtime', '切换运行时列')[locale],
    previous: localized('Previous package', '上一个包')[locale],
    next: localized('Next package', '下一个包')[locale],
    formatPageLabel: (value: number) => (locale === 'zh' ? `第 ${value} 页` : `Page ${value}`),
    hasPrevious: page > 1,
    hasNext: page < packages.length,
  };
}

export const adapterPackageNames = {
  vue: '@neoverse-ui/vue',
  react: '@neoverse-ui/react',
} as const;

export const appCopy = {
  pageTitle: localized('Neoverse UI Design Lab', 'Neoverse UI 设计实验室'),
  framePageTitle: localized('{title} — {theme}', '{title} — {theme}'),
  brand: localized('Neoverse UI', 'Neoverse UI'),
  designLab: localized('Design Lab', '设计实验室'),
  previewStage: localized('Preview Stage', '预览区'),
  loadingPreview: localized('Loading preview…', '正在加载预览…'),
  navigation: {
    label: localized('Explorer', '资源浏览'),
    modulesLabel: localized('Design Lab components', '设计实验室组件'),
    open: localized('Open Explorer', '打开资源浏览'),
    close: localized('Close Explorer', '关闭资源浏览'),
    overview: localized('Overview', '总览'),
  },
  inspector: {
    label: localized('Inspector', '检查器'),
    open: localized('Open Inspector', '打开检查器'),
    close: localized('Close Inspector', '关闭检查器'),
    information: localized('Information', '信息'),
    family: localized('Family', '分类'),
    selectionId: localized('Selection ID', '所选项目 ID'),
    apis: localized('Component APIs', '组件 API'),
    packages: localized('Packages', '所属包'),
    properties: localized('Properties', '属性'),
    fixedSpecimen: localized(
      'This page is read-only. Use the stage to interact with it.',
      '此页面为只读。可在预览区中体验实际交互。',
    ),
    states: localized('Variants and states', '变体与状态'),
    statesDescription: localized(
      'Open the isolated preview to compare the available states.',
      '打开独立预览以对比可用状态。',
    ),
    editable: localized(
      'Only the listed fields can be edited. Other parameters stay as provided by the page or component.',
      '仅可编辑下列字段。其余参数由页面或组件决定。',
    ),
  },
  overview: {
    description: localized(
      'One component library for Vue\u00a03 and React\u00a019, with shared colors, motion and materials.',
      '面向 Vue 3 与 React 19 的组件库。\n用同一套色彩、动效与材质构建界面。',
    ),
    start: localized('Get started', '快速接入'),
    reference: localized('Docs', '查看文档'),
    compare: localized('Compare materials', '对比组件材质'),
    compareHint: localized(
      'Switch between Solid, Frosted and Aurora Glass on the same backdrop. Open the Inspector to adjust the glass tier.',
      '在同一背景上切换实体、磨砂与极光玻璃。打开检查器调整玻璃层级。',
    ),
    button: localized('Try Button', '试用按钮'),
    surface: localized('View Surface', '查看表面组件'),
    current: localized('Current sample', '当前示例'),
    tier: localized('Glass tier', '玻璃层级'),
    optics: localized('Material properties', '材质参数'),
    api: localized('Component API', '组件 API'),
    preset: localized('Surface preset', '表面预设'),
    blur: localized('Backdrop blur', '背景模糊'),
    saturation: localized('Saturation', '饱和度'),
    hint: localized(
      'Choose a component in Explorer to edit its properties.',
      '选择组件，查看并调整属性。',
    ),
  },
  module: {
    themeNames: {
      light: localized('Light', '浅色'),
      dark: localized('Dark', '深色'),
    },
  },
  theme: {
    label: localized('Playground theme', '实验室主题'),
    example: localized('Palette example', '配色示例'),
    options: {
      system: localized('System', '跟随系统'),
      light: localized('Light', '浅色'),
      dark: localized('Dark', '深色'),
    },
  },
  materialLabel: localized('Playground material', '实验室材质'),
  language: {
    label: localized('Language', '语言'),
    options: {
      en: localized('EN', '英文'),
      zh: localized('中文', '中文'),
    },
  },
  stageBackground: {
    label: localized('Stage background', '预览区背景'),
    caption: localized('Background', '背景'),
    options: {
      canvas: localized('Solid', '纯色'),
      tint: localized('Tint', '淡色'),
      gradient: localized('Gradient', '渐变'),
      optical: localized('Optical', '光学'),
    },
  },
  frame: {
    invalidTheme: localized(
      'Frame theme must be "light" or "dark".',
      'Frame 主题必须是“light”或“dark”。',
    ),
  },
  server: {
    assetsLabel: localized('Design Lab assets', '设计实验室资源'),
    assetsUnavailable: localized('{asset} has not been built yet.', '{asset} 尚未构建。'),
    notFound: localized('Not found', '未找到。'),
  },
} as const;

export const moduleCopy = {
  ...foundationsModuleCopy,
  ...controlsModuleCopy,
  ...workspaceModuleCopy,
  composition: compositionModuleCopy,
} as const;

export { tokenCopy };
