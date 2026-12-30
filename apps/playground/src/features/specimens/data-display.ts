import {
  type AvatarProps,
  type DisclosureProps,
  type StatCardProps,
  type TableProps,
  type TabsProps,
  UiAvatar,
  UiBadge,
  UiButton,
  UiCard,
  UiDisclosure,
  UiStatCard,
  UiTable,
  UiTabs,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import EmptyStatePreview from '../../catalogue/display/EmptyStatePreview.vue';
import {
  type Locale,
  localize,
  localized,
  tabsVariantOptions,
} from '../../content/playground-content';
import LabIcon from '../workspace/LabIcon.vue';
import { defineSpecimen } from './lab-specimen-config';
import { radius, shapeLabel, sizeLabel, sizeOptions, surfaceLabel, surfaceOptions } from './shared';

const tabsLabel = localized('Member sections', '成员页面分区');
const tabOptions = [
  { value: 'overview', label: localized('Overview', '概览'), disabled: false },
  { value: 'disabled', label: localized('Disabled', '未启用'), disabled: true },
  { value: 'activity', label: localized('Activity', '动态'), disabled: false },
] as const;
const enabledTabs = tabOptions.filter((option) => !option.disabled);
type TabValue = (typeof enabledTabs)[number]['value'];

function memberTabOptions(locale: Locale): TabsProps['options'] {
  return tabOptions.map(({ label, ...option }) => ({ ...option, label: localize(label, locale) }));
}

const localizedTabs = { en: memberTabOptions('en'), zh: memberTabOptions('zh') };
const memberPanels = {
  overview: {
    title: localized('Member profile', '成员资料'),
    detail: localized('Alex Morgan · Design team · Maintainer', 'Alex Morgan · 设计团队 · 维护者'),
  },
  activity: {
    title: localized('Recent activity', '近期动态'),
    detail: localized(
      'Alex reviewed the workspace navigation update.',
      'Alex 审阅了工作区导航更新。',
    ),
  },
} as const;

/** The editable Tabs specimen */
export const tabs = defineSpecimen<
  Pick<TabsProps, 'variant' | 'radius' | 'stretch'>,
  { modelValue: TabValue }
>()({
  initialProps: { variant: 'standard', stretch: false },
  initialState: () => ({ modelValue: 'overview' }),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: localized('Appearance', '外观'),
        options: tabsVariantOptions,
      },
      radius,
      stretch: { kind: 'boolean', label: localized('Fill row', '铺满整行') },
    },
    state: {
      modelValue: {
        kind: 'select',
        label: localized('Selected Tab', '所选标签页'),
        options: enabledTabs,
      },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      UiTabs,
      {
        ...props,
        modelValue: state.modelValue,
        'onUpdate:modelValue': (value: string) => {
          const option = enabledTabs.find((entry) => entry.value === value);
          if (option !== undefined) setState('modelValue', option.value);
        },
        options: localizedTabs[locale],
        ariaLabel: localize(tabsLabel, locale),
        class: 'flex w-full max-w-96 flex-col items-center text-center',
        'data-tabs-sample': '',
      },
      {
        default: ({ value }: { value: string }) => {
          const tab = enabledTabs.find((entry) => entry.value === value);
          if (!tab) return null;
          const panel = memberPanels[tab.value];
          return h('div', { class: 'grid gap-1' }, [
            h(
              'h3',
              { class: 'text-body-sm font-semibold text-primary' },
              localize(panel.title, locale),
            ),
            h(
              'p',
              { class: 'min-h-[2lh] text-body-sm text-secondary' },
              localize(panel.detail, locale),
            ),
          ]);
        },
      },
    ),
});

const avatarShapeOptions = [
  { value: 'circle', label: localized('Circle', '圆形') },
  { value: 'rounded', label: localized('Rounded', '圆角') },
] as const;
const avatarPlaceholderOptions = [
  { value: 'initials', label: localized('Initials', '首字母') },
  { value: 'icon', label: localized('Default icon', '默认图标') },
] as const;

/** The editable Avatar specimen */
export const avatar = defineSpecimen<AvatarProps>()({
  initialProps: { size: 'md', shape: 'circle', placeholder: 'initials', src: '' },
  initialState: () => ({}),
  controls: {
    props: {
      size: { kind: 'select', label: sizeLabel, options: sizeOptions },
      shape: { kind: 'select', label: shapeLabel, options: avatarShapeOptions },
      radius,
      src: { kind: 'text', label: localized('Image URL', '图片地址') },
      placeholder: {
        kind: 'select',
        label: localized('Placeholder', '占位样式'),
        options: avatarPlaceholderOptions,
      },
    },
  },
  render: ({ props }) =>
    h(UiAvatar, {
      ...props,
      name: 'Shenshijun',
      fallback: 'SSJ',
      'data-avatar-sample': '',
    }),
});

const tableCaption = localized('Team access', '团队成员权限');
const tableColumns = [
  localized('Member', '成员'),
  localized('Team', '部门'),
  localized('Access', '权限状态'),
  localized('Last visit', '上次访问'),
  localized('Action', '操作'),
];
const tableRows = [
  ['Alex Morgan', localized('Design', '产品设计部'), '09:42'],
  ['Lin Chen', localized('Engineering', '技术开发部'), '09:18'],
  ['Maya Rao', localized('Operations', '运营部'), '08:56'],
  ['Ellis Park', localized('Engineering', '技术开发部'), '08:31'],
  ['Kim Liu', localized('Design', '产品设计部'), '08:05'],
] as const;
const enabledAccess = localized('Active', '已启用');
const pausedAccess = localized('Paused', '已暂停');
const pauseAccess = localized('Pause', '暂停');
const resumeAccess = localized('Resume', '恢复');

/** The editable Table specimen */
export const table = defineSpecimen<TableProps, { paused: string[] }>()({
  initialProps: { striped: true, hoverable: true, stacked: false, glassNesting: 'local' },
  initialState: () => ({ paused: ['Maya Rao'] }),
  controls: {
    props: {
      striped: { kind: 'boolean', label: localized('Striped', '斑马纹') },
      hoverable: { kind: 'boolean', label: localized('Hoverable', '悬停高亮') },
      stacked: { kind: 'boolean', label: localized('Stack narrow rows', '窄表格逐行堆叠') },
      radius,
      glassNesting: {
        kind: 'select',
        label: localized('Backdrop and shadow', '背景采样与阴影'),
        options: [
          { value: 'local', label: localized('Standalone table', '独立表格') },
          { value: 'inherit', label: localized('Share a card', '复用卡片表面') },
        ],
      },
    },
  },
  render: ({ props, locale, state, setState }) => {
    const caption = localize(tableCaption, locale);
    const labels = tableColumns.map((column) => localize(column, locale));
    const grid = h(
      UiTable,
      { ...props, caption, 'aria-label': caption, 'data-data-display-table': '' },
      () => [
        h('thead', [
          h(
            'tr',
            labels.map((label) => h('th', { scope: 'col' }, label)),
          ),
        ]),
        h(
          'tbody',
          tableRows.map(([name, team, time]) => {
            const paused = state.paused.includes(name);
            const action = localize(paused ? resumeAccess : pauseAccess, locale);
            return h('tr', { key: name }, [
              h('td', { 'data-label': labels[0] }, [h('strong', name)]),
              h('td', { 'data-label': labels[1] }, localize(team, locale)),
              h('td', { 'data-label': labels[2] }, [
                h(UiBadge, { variant: paused ? 'warning' : 'success', size: 'sm' }, () =>
                  localize(paused ? pausedAccess : enabledAccess, locale),
                ),
              ]),
              h('td', { 'data-label': labels[3] }, [h('time', { datetime: time }, time)]),
              h('td', { 'data-label': labels[4], 'data-table-action': '' }, [
                h(
                  UiButton,
                  {
                    size: 'sm',
                    variant: 'secondary',
                    'aria-label': `${action} ${name}`,
                    onClick: () =>
                      setState(
                        'paused',
                        paused
                          ? state.paused.filter((item) => item !== name)
                          : [...state.paused, name],
                      ),
                  },
                  () => action,
                ),
              ]),
            ]);
          }),
        ),
      ],
    );
    return props.glassNesting === 'inherit' ? h(UiCard, { class: 'min-w-0' }, () => grid) : grid;
  },
});

const disclosureCopy = {
  summary: localized('Implementation notes', '实现说明'),
  body: localized(
    'Consumers own the content; the shared component owns summary geometry, focus feedback, and state treatment.',
    '消费端负责内容，共享组件负责摘要几何、焦点反馈与状态表现。',
  ),
};

/** The editable Disclosure specimen */
export const disclosure = defineSpecimen<Pick<DisclosureProps, 'radius'>, { open: boolean }>()({
  initialProps: {},
  initialState: () => ({ open: false }),
  controls: {
    props: { radius },
    state: { open: { kind: 'boolean', label: localized('Expanded', '已展开') } },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      UiDisclosure,
      {
        ...props,
        summary: localize(disclosureCopy.summary, locale),
        open: state.open,
        class: 'w-full max-w-container-sm',
        'data-data-display-disclosure': state.open ? 'open' : 'closed',
        'onUpdate:open': (value: boolean) => setState('open', value),
      },
      () => h('p', { class: 'text-body-sm text-secondary' }, localize(disclosureCopy.body, locale)),
    ),
});

type EmptyStatePreviewProps = Pick<
  InstanceType<typeof EmptyStatePreview>['$props'],
  'category' | 'variant'
>;

/** The editable Empty State specimen */
export const emptyState = defineSpecimen<
  EmptyStatePreviewProps,
  { projectCreated: boolean; filterActive: boolean }
>()({
  initialProps: { category: 'all', variant: 'scenario' },
  initialState: () => ({ projectCreated: false, filterActive: true }),
  controls: {
    props: {
      category: {
        kind: 'select',
        group: 'content',
        label: localized('Scenario category', '场景分类'),
        options: [
          { value: 'all', label: localized('All scenarios', '全部场景') },
          { value: 'onboarding', label: localized('Onboarding', '首次使用') },
          { value: 'search', label: localized('No results', '无匹配结果') },
          { value: 'activity', label: localized('No activity', '暂无活动') },
          { value: 'access', label: localized('Restricted access', '权限受限') },
        ],
      },
      variant: {
        kind: 'select',
        group: 'appearance',
        label: localized('Variant', '样式'),
        options: [
          { value: 'scenario', label: localized('Match scenario', '随场景') },
          { value: 'default', label: localized('Centered', '居中引导') },
          { value: 'outlined', label: localized('Outlined panel', '虚线面板') },
          { value: 'compact', label: localized('Compact row', '紧凑列表行') },
          { value: 'subtle', label: localized('Subtle surface', '柔和表面') },
        ],
      },
    },
  },
  render: ({ locale, props, state, setState }) =>
    h(EmptyStatePreview, {
      ...props,
      locale,
      projectCreated: state.projectCreated,
      filterActive: state.filterActive,
      'onUpdate:projectCreated': (value: boolean) => setState('projectCreated', value),
      'onUpdate:filterActive': (value: boolean) => setState('filterActive', value),
    }),
});

/** The editable StatCard specimen */
export const statCard = defineSpecimen<StatCardProps>()({
  initialProps: { surface: 'auto' },
  initialState: () => ({}),
  controls: {
    props: {
      surface: { kind: 'select', label: surfaceLabel, options: surfaceOptions },
    },
  },
  render: ({ props, locale }) => {
    const label = localize(localized('Latency', '延迟'), locale);
    return h(
      UiStatCard,
      {
        ...props,
        label,
        value: 0,
        unit: 'ms',
        footnote: localize(
          localized('Native value, including zero', '支持原生数值，包括零'),
          locale,
        ),
      },
      {
        label: () =>
          h('span', { class: 'ui-section-title ui-section-title--success' }, [
            h(LabIcon, { name: 'activity' }),
            label,
          ]),
      },
    );
  },
});
