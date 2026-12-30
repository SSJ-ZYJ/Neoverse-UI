import { interactionRules } from '../../content/interaction-rules';
import { type LocalizedText, localized } from '../../content/playground-content';
import type { FamilyId, SpecimenId } from '../catalogue/lab-modules';

export const standardsTitle = localized('Design standards', '设计规范');

/** Each principle points to a working catalogue example, not a second gallery. */
interface Standard {
  label: LocalizedText;
  title: LocalizedText;
  rules: readonly LocalizedText[];
  exercise: LocalizedText;
  specimen: SpecimenId;
}

export const standards = {
  interaction: {
    label: localized('Interaction', '交互反馈'),
    title: localized('Only the target responds', '只让可操作的目标回应'),
    rules: interactionRules,
    exercise: localized(
      'Toggle reminders, then press Tab to compare the inline link and the action.',
      '切换提醒，再按 Tab，对比正文链接与独立操作的反馈。',
    ),
    specimen: 'foundation-hover',
  },
  color: {
    label: localized('Color', '语义色彩'),
    title: localized('Name the status as well as coloring it', '让状态不只靠颜色表达'),
    rules: [
      localized(
        'Use the same semantic role for a status in light and dark themes.',
        '浅色和深色主题使用相同的语义角色，不直接指定色值。',
      ),
      localized(
        'Pair success, warning and error colors with explicit text. Explain what to do next.',
        '成功、警告和错误都配上明确文字，说明下一步能做什么。',
      ),
      localized(
        'Reserve the strongest action color for the main task, not every clickable item.',
        '把强调色留给主要任务，不要把所有可点击项都涂成强调色。',
      ),
    ],
    exercise: localized(
      'Publish or withdraw the draft. Check the status again in the other theme.',
      '发布或撤回草稿，切换主题后再辨认状态。',
    ),
    specimen: 'foundation-semantic-colors',
  },
  typography: {
    label: localized('Typography', '文字排版'),
    title: localized('Give each line a job', '用层级组织阅读顺序'),
    rules: [
      localized(
        'Use heading levels for structure and weight for emphasis. Keep supporting copy quieter than the title.',
        '用标题层级表达结构，用字重突出重点。说明文字弱于标题，但仍须清晰可读。',
      ),
      localized(
        'Let long text wrap. Do not crop labels when the language or text size changes.',
        '长文本自然换行，切换语言或放大字号后不截断标签。',
      ),
      localized(
        'Use a monospace face for code. Keep article links in the flow of the sentence.',
        '代码使用等宽字体，正文链接放在完整的句子里。',
      ),
    ],
    exercise: localized(
      'Switch languages to compare the heading, introduction and code label.',
      '切换中英文，观察标题、说明和代码名称如何换行。',
    ),
    specimen: 'foundation-typography',
  },
  layout: {
    label: localized('Layout', '布局与间距'),
    title: localized('Group related fields with space', '用间距表达分组'),
    rules: [
      localized(
        'Keep labels close to their fields. Leave more space between groups than within a group.',
        '标签紧邻控件，组间留白大于组内间距。',
      ),
      localized(
        'Let the available width decide when to stack fields. Keep reading and keyboard order consistent.',
        '根据容器可用宽度决定何时换行，保持阅读顺序与键盘顺序一致。',
      ),
      localized(
        'Use a larger radius on the outer panel than on the controls inside it.',
        '外层面板圆角大于内部控件圆角，避免多层描边。',
      ),
    ],
    exercise: localized(
      'Edit a field, then narrow the form. Its content stays in place as the columns change.',
      '编辑字段后收窄表单，观察分栏变化时输入内容是否保留。',
    ),
    specimen: 'layout-container-query',
  },
  materials: {
    label: localized('Materials', '材质选择'),
    title: localized('Choose a surface for its backdrop', '根据背景选择材质'),
    rules: [
      localized(
        'Solid keeps long text and dense data independent of the backdrop.',
        '实体隔绝背景干扰，适合长文和密集数据。',
      ),
      localized(
        'Frosted softens busy imagery behind a panel or toolbar without an optical rim.',
        '磨砂柔化复杂背景，适合面板和工具栏，不增加光学边缘。',
      ),
      localized(
        'Use one Aurora Glass surface for floating tools. Avoid stacking translucent layers inside it.',
        '悬浮工具可用一层极光玻璃承载，内部控件避免重复叠加透明材质。',
      ),
    ],
    exercise: localized(
      'Change only the panel material and compare the same background through it.',
      '只切换面板材质，对比同一背景下的遮挡、模糊和边缘。',
    ),
    specimen: 'materials-core',
  },
  motion: {
    label: localized('Motion', '动效节奏'),
    title: localized('Use motion to explain a change', '只为状态变化添加动效'),
    rules: [
      localized(
        'Respond immediately to a press. Let the user follow content when the layout moves.',
        '按下立即反馈，布局变化给视线留出跟随内容的时间。',
      ),
      localized(
        'Use the component’s built-in transition. Do not add a second animation to its container.',
        '优先使用组件内置过渡，不在外层重复添加动画。',
      ),
      localized(
        'With reduced motion, the new state must still be clear without animation.',
        '开启减少动态效果后，即使没有过渡也要能辨认最终状态。',
      ),
    ],
    exercise: localized(
      'Expand the question and watch the next line move with the answer.',
      '展开问题，观察下方内容如何随答案移动。',
    ),
    specimen: 'foundation-motion-disclosure',
  },
  accessibility: {
    label: localized('Accessibility', '无障碍'),
    title: localized('Make every action reachable without hover', '不用悬停也能完成操作'),
    rules: [
      localized(
        'Keep labels visible on touch screens. Enlarge the hit area without stretching the control.',
        '触屏上直接显示操作名称，扩大触控热区而不拉伸控件。',
      ),
      localized(
        'Keep focus visible. Disabled controls must not activate or show press feedback.',
        '保留清晰的焦点环，禁用控件不可触发，也不显示按压反馈。',
      ),
      localized(
        'Do not depend on blur or animation to explain state. Preserve contrast when transparency is reduced.',
        '状态不能依赖模糊或动画表达，减少透明度后仍须保持对比度。',
      ),
    ],
    exercise: localized(
      'Use Tab and Space to confirm the choice, then activate the enabled button.',
      '用 Tab 聚焦、空格确认选择，再操作已启用的按钮。',
    ),
    specimen: 'composition-accessibility-mode',
  },
} as const satisfies Record<string, Standard>;

export type StandardId = keyof typeof standards;

const byFamily = {
  foundations: 'color',
  'layout-elevation': 'layout',
  materials: 'materials',
  motion: 'motion',
  actions: 'interaction',
  forms: 'accessibility',
  navigation: 'interaction',
  overlays: 'accessibility',
  feedback: 'color',
  'data-display': 'color',
  surfaces: 'materials',
  content: 'typography',
  terminal: 'typography',
  'reading-scenes': 'typography',
  'workspace-scenes': 'layout',
} as const satisfies Record<Exclude<FamilyId, 'lab'>, StandardId>;

const byPage: Readonly<Record<string, StandardId | undefined>> = {
  'foundation-typography': 'typography',
  'foundation-hover': 'interaction',
  'data-display-prose': 'typography',
  'data-display-disclosure': 'motion',
  'composition-project-card': 'interaction',
  'composition-floating-toolbar': 'materials',
  'composition-accessibility-mode': 'accessibility',
  'composition-forms-auth': 'accessibility',
  'composition-docs-navigation-group': 'interaction',
  'composition-docs-toolbar': 'materials',
  'composition-media-gallery': 'interaction',
  'composition-data-management': 'color',
  'composition-control-cluster': 'interaction',
  'composition-standard-mode': 'materials',
  'overlays-hover-card': 'interaction',
} satisfies Partial<Record<SpecimenId, StandardId>>;

export function relatedStandard(family: FamilyId, page: string) {
  return byPage[page] ?? (family === 'lab' ? undefined : byFamily[family]);
}
