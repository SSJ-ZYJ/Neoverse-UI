import { compositionModuleCopy } from './composition-scenes-copy';
import { controlsModuleCopy } from './controls-copy';
import { foundationsModuleCopy } from './foundations-copy';
import { localized } from './locale';
import { tokenCopy, workspaceModuleCopy } from './workspace-copy';

export {
  catalogueSecondary,
  formatLocalized,
  isLocale,
  type Locale,
  type LocalizedText,
  localize,
  localized,
  localizedTerm,
} from './locale';

/** Tabs appearance choices shared by the Inspector and both adapter galleries */
export const tabsVariantOptions = [
  { value: 'standard', label: localized('Standard', '标准') },
  { value: 'underline', label: localized('Underline', '下划线') },
  { value: 'pill', label: localized('Pill', '胶囊') },
  { value: 'card', label: localized('Card', '卡片式') },
] as const;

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
    editable: localized(
      'Only the listed fields can be edited. Other parameters stay as provided by the page or component.',
      '仅可编辑下列字段。其余参数由页面或组件决定。',
    ),
  },
  overview: {
    eyebrow: localized('Workspace overview', '工作区总览'),
    title: localized('Design. Preview. Refine.', '设计、预览、校准。'),
    description: localized(
      'Explore tokens, components, and patterns in one interactive workspace.',
      '在同一个工作区中探索设计变量、组件与组合场景。',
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
