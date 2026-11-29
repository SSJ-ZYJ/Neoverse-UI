import { type LocalizedText, localized } from '../../content/playground-content';

export const canvasKinds = ['docs', 'stage'] as const;
export type CanvasKind = (typeof canvasKinds)[number];

export const docsWidthKinds = ['reading', 'wide'] as const;
export type DocsWidthKind = (typeof docsWidthKinds)[number];

export const labDomains = [
  { id: 'foundations', label: localized('Foundations', '设计基础') },
  { id: 'components', label: localized('Components', '基础组件') },
  { id: 'compositions', label: localized('Compositions', '综合场景') },
  { id: 'lab', label: localized('Lab', '实验室') },
] as const;

export type DomainId = (typeof labDomains)[number]['id'];
export type FamilyKind = 'design' | 'utility';

export interface LabFamily {
  readonly id: string;
  readonly domain: DomainId;
  readonly label: LocalizedText;
  readonly description: LocalizedText;
  readonly canvas: CanvasKind;
  readonly kind: FamilyKind;
}

/**
 * Component-first Explorer taxonomy organized under four architectural domains:
 * Foundations, Components, Compositions, and Lab tools.
 */
export const labFamilies = [
  {
    id: 'foundations',
    domain: 'foundations',
    label: localized('Color & typography', '色彩与排版'),
    description: localized(
      'Primitive palettes, semantic color roles, and type scale tokens.',
      '基础色板、语义色彩角色与字体层级令牌。',
    ),
    canvas: 'docs',
    kind: 'design',
  },
  {
    id: 'layout-elevation',
    domain: 'foundations',
    label: localized('Layout & elevation', '布局与阴影'),
    description: localized(
      'Spacing grid, corner radii, borders, and elevation shadows.',
      '间距网格、圆角、边框与层级阴影令牌。',
    ),
    canvas: 'docs',
    kind: 'design',
  },
  {
    id: 'materials',
    domain: 'foundations',
    label: localized('Materials', '材质系统'),
    description: localized(
      'Side-by-side Solid, Frosted, and Aurora Glass comparisons, surface presets, and scope resolution.',
      '实体、磨砂与极光玻璃三材质并排对照、表面预设与作用域解析。',
    ),
    canvas: 'docs',
    kind: 'design',
  },
  {
    id: 'motion',
    domain: 'foundations',
    label: localized('Motion', '动效系统'),
    description: localized(
      'Motion tokens, presence, transitions, and page choreography.',
      '动效令牌、出场入场、过渡与页面编排。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'actions',
    domain: 'components',
    label: localized('Actions', '操作'),
    description: localized(
      'Buttons, icon buttons, and destination actions.',
      '按钮、图标按钮与目标操作链接。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'forms',
    domain: 'components',
    label: localized('Forms', '表单'),
    description: localized(
      'Text, choice, validation, and selection controls.',
      '文本、选择、校验与选择控件。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'navigation',
    domain: 'components',
    label: localized('Navigation', '导航'),
    description: localized(
      'Breadcrumbs, navigation items, tabs, pagination, and docks.',
      '面包屑、导航项、标签页、分页与导航栏。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'overlays',
    domain: 'components',
    label: localized('Overlays', '浮层'),
    description: localized(
      'Top-layer menus, dialogs, drawers, and tooltips.',
      '顶层菜单、对话框、抽屉与工具提示。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'feedback',
    domain: 'components',
    label: localized('Feedback', '反馈'),
    description: localized(
      'Status, notices, loading placeholders, and transient messages.',
      '状态、提示、加载占位与短暂消息。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'data-display',
    domain: 'components',
    label: localized('Data display', '数据展示'),
    description: localized(
      'Tables, avatars, disclosure, metrics, timelines, and step flows.',
      '表格、头像、渐进披露、指标、时间线与步骤流。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'surfaces',
    domain: 'components',
    label: localized('Surfaces & containers', '表面与容器'),
    description: localized(
      'Surface plates, cards, control groups, and custom scrollbars.',
      '表面底板、卡片、控件组与滚动条容器。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'content',
    domain: 'components',
    label: localized('Content blocks', '内容块'),
    description: localized(
      'GFM fenced code blocks, alert callouts, and multi-variant dividers.',
      'GFM 围栏代码块、语义提示块与多变体分隔线。',
    ),
    canvas: 'docs',
    kind: 'design',
  },
  {
    id: 'terminal',
    domain: 'components',
    label: localized('Terminal', '终端'),
    description: localized(
      'Terminal surfaces, transcripts, prompts, and echo composition.',
      '终端表面、记录、提示与回显组合。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'reading-scenes',
    domain: 'compositions',
    label: localized('Reading & docs', '阅读与文档'),
    description: localized(
      'Complete Markdown articles, reading compositions, and documentation surface patterns.',
      '完整 Markdown 正文、阅读组合与文档界面场景。',
    ),
    canvas: 'docs',
    kind: 'design',
  },
  {
    id: 'workspace-scenes',
    domain: 'compositions',
    label: localized('Workspace scenes', '工作区场景'),
    description: localized(
      'Multi-component workspace layouts, toolbars, cards, and transparency modes.',
      '多组件工作区布局、工具栏、项目卡片与无障碍降级模式。',
    ),
    canvas: 'stage',
    kind: 'design',
  },
  {
    id: 'lab',
    domain: 'lab',
    label: localized('Lab tools', '实验室工具'),
    description: localized(
      'Consumer parity, contract lab, and Giscus theme fixtures.',
      '消费端一致性、契约实验室与 Giscus 主题夹具。',
    ),
    canvas: 'docs',
    kind: 'utility',
  },
] as const satisfies readonly LabFamily[];

export type FamilyId = (typeof labFamilies)[number]['id'];
export type LabFamilyEntry = (typeof labFamilies)[number];
