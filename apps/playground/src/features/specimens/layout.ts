import {
  type DataTableProps,
  type DatePickerProps,
  type ScrollAreaProps,
  type SidebarProps,
  UiDataTable,
  UiDatePicker,
  UiNavigationItem,
  UiScrollArea,
  UiSidebar,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { localize, localized } from '../../content/playground-content';
import {
  followPreviewLink,
  previewDestinationHref,
  readPreviewDestination,
} from '../../runtime/navigation-preview-route';
import { bothRails } from '../../runtime/scrollbars';
import LabIcon from '../workspace/LabIcon.vue';
import { defineSpecimen } from './lab-specimen-config';
import { disabled, radius } from './shared';

const readonly = { kind: 'boolean', label: localized('Read-only', '只读') } as const;

const sidebarGroups = [
  {
    label: localized('Workspace', '工作区'),
    stretch: true,
    items: [
      {
        id: 'overview',
        icon: 'home',
        label: localized('Overview', '概览'),
        description: localized(
          'Jump into a project, find a teammate, or manage the workspace.',
          '打开项目、查找成员，或管理工作区。',
        ),
      },
      {
        id: 'projects',
        icon: 'folder',
        label: localized('Projects', '项目'),
        description: localized(
          'Browse the projects shared with this workspace.',
          '查看此工作区共享的项目。',
        ),
      },
    ],
  },
  {
    label: localized('Administration', '管理'),
    stretch: false,
    items: [
      {
        id: 'members',
        icon: 'users',
        label: localized('Members', '成员'),
        description: localized(
          'Find people and see who has access to the workspace.',
          '查找成员并查看谁拥有工作区访问权限。',
        ),
      },
      {
        id: 'settings',
        icon: 'sliders',
        label: localized('Settings', '设置'),
        description: localized(
          'Manage workspace preferences and permissions.',
          '管理工作区偏好与权限。',
        ),
      },
      {
        id: 'audit',
        icon: 'activity',
        label: localized('Audit log', '操作审计'),
        description: localized('Review changes to workspace access.', '查看工作区权限变更记录。'),
      },
    ],
  },
] as const;
const sidebarItems = [...sidebarGroups[0].items, ...sidebarGroups[1].items] as const;
type SidebarDestination = (typeof sidebarItems)[number]['id'];

/** The editable Sidebar specimen */
export const sidebar = defineSpecimen<
  Pick<SidebarProps, 'ariaLabel' | 'expandLabel' | 'collapseLabel'>,
  { collapsed: boolean; active: SidebarDestination }
>()({
  initialProps: {
    ariaLabel: 'Workspace sidebar',
    expandLabel: 'Expand sidebar',
    collapseLabel: 'Collapse sidebar',
  },
  initialState: () => {
    const destination = readPreviewDestination('sidebar');
    return {
      collapsed: false,
      active: sidebarItems.find((item) => item.id === destination)?.id ?? 'overview',
    };
  },
  note: localized('Collapse to compare widths. Drag within groups.', '折叠对比行宽，可组内拖动。'),
  controls: {
    props: {
      ariaLabel: { kind: 'text', label: localized('Accessible label', '无障碍标签') },
      expandLabel: { kind: 'text', label: localized('Expand label', '展开标签') },
      collapseLabel: { kind: 'text', label: localized('Collapse label', '折叠标签') },
    },
  },
  render: ({ props, state, setState, locale }) => {
    const active = sidebarItems.find((item) => item.id === state.active) ?? sidebarItems[0];
    const destinationLink = (id: SidebarDestination) => {
      const href = previewDestinationHref('sidebar', id);
      return {
        href,
        onClick: (event: MouseEvent) => {
          if (followPreviewLink(event, href)) setState('active', id);
        },
      };
    };
    const workspace = localize(localized('Workspace', '工作区'), locale);
    const title = localize(active.label, locale);
    return h(
      'div',
      {
        class:
          'mx-auto grid h-80 w-full max-w-container-md grid-cols-[auto_minmax(0,1fr)] overflow-hidden rounded-panel border border-subtle bg-surface-subtle',
      },
      [
        h(
          UiSidebar,
          {
            ...props,
            class: 'max-w-[42vw] rounded-[var(--neoverse-radius-none)]',
            collapsed: state.collapsed,
            'onUpdate:collapsed': (value: boolean) => setState('collapsed', value),
          },
          {
            header: () =>
              h('div', { class: 'flex min-w-0 items-center gap-2 px-1' }, [
                h(
                  'span',
                  {
                    class:
                      'grid size-7 shrink-0 place-items-center rounded-control bg-accent-soft text-accent-primary',
                  },
                  [h(LabIcon, { name: 'material' })],
                ),
                h('div', { class: 'ui-sidebar__label min-w-0' }, [
                  h(
                    'div',
                    { class: 'truncate text-body-sm font-semibold text-primary' },
                    'Neoverse',
                  ),
                  h('div', { class: 'truncate text-caption text-secondary' }, workspace),
                ]),
              ]),
            default: () =>
              sidebarGroups.map(({ label, items, stretch }) =>
                h('div', { key: label.en, class: 'grid min-w-0 gap-1' }, [
                  state.collapsed
                    ? null
                    : h(
                        'p',
                        { class: 'px-2 text-caption text-secondary', 'aria-hidden': 'true' },
                        localize(label, locale),
                      ),
                  h(
                    'ul',
                    {
                      class: 'm-0 grid min-w-0 list-none gap-1 p-0',
                      'aria-label': localize(label, locale),
                      'data-neoverse-selection-group': '',
                    },
                    items.map((item) =>
                      h('li', { key: item.id, class: 'grid min-w-0' }, [
                        h(
                          UiNavigationItem,
                          {
                            ...destinationLink(item.id),
                            label: localize(item.label, locale),
                            active: state.active === item.id,
                            compact: state.collapsed,
                            stretch,
                            indicatorPlacement: 'start',
                            title: localize(item.label, locale),
                          },
                          { icon: () => h(LabIcon, { name: item.icon }) },
                        ),
                      ]),
                    ),
                  ),
                ]),
              ),
            footer: () =>
              h(
                'div',
                { class: 'flex min-w-0 items-center gap-2 border-t border-subtle px-1 pt-2' },
                [
                  h(
                    'span',
                    {
                      class:
                        'grid size-7 shrink-0 place-items-center rounded-full bg-surface-raised text-caption font-semibold text-primary',
                      'aria-label': state.collapsed ? 'SSJ' : undefined,
                      'aria-hidden': state.collapsed ? undefined : 'true',
                      role: state.collapsed ? 'img' : undefined,
                    },
                    'S',
                  ),
                  h(
                    'span',
                    { class: 'ui-sidebar__label truncate text-body-sm text-secondary' },
                    'SSJ',
                  ),
                ],
              ),
          },
        ),
        h(
          'section',
          { ...bothRails, class: 'min-w-0 overflow-auto p-4 sm:p-6', 'aria-label': title },
          [
            h('p', { class: 'm-0 mb-2 text-caption font-medium text-secondary' }, workspace),
            h('h3', { class: 'm-0 mb-2 text-title-sm text-primary' }, title),
            h(
              'p',
              { class: 'm-0 max-w-prose text-body-sm text-secondary' },
              localize(active.description, locale),
            ),
            active.id === 'overview'
              ? h(
                  'div',
                  { class: 'mt-4 grid max-w-xs gap-1 border-t border-subtle pt-2' },
                  sidebarItems.slice(1).map((item) =>
                    h(
                      'a',
                      {
                        key: item.id,
                        ...destinationLink(item.id),
                        class:
                          'ui-hover-wash flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-start text-body-sm text-secondary',
                      },
                      [
                        h(LabIcon, { name: item.icon }),
                        h('span', { class: 'min-w-0 flex-1' }, localize(item.label, locale)),
                        h(LabIcon, { name: 'chevron' }),
                      ],
                    ),
                  ),
                )
              : null,
          ],
        ),
      ],
    );
  },
});

const scrollAreaChanges = [
  {
    title: localized('Keyboard navigation', '键盘导航'),
    detail: localized(
      'Tab reaches the viewport before its contents.',
      '按 Tab 键可先聚焦滚动区域。',
    ),
  },
  {
    title: localized('Fixed header', '固定标题'),
    detail: localized(
      'The heading stays visible as the list scrolls.',
      '滚动列表时，标题仍然可见。',
    ),
  },
  {
    title: localized('Scroll directions', '滚动方向'),
    detail: localized(
      'Try horizontal or both in the Inspector.',
      '可在检查器中切换为水平或双向滚动。',
    ),
  },
  {
    title: localized('Overflow cues', '溢出提示'),
    detail: localized(
      'Content fades at each edge with more to scroll.',
      '仍有内容的边缘会逐渐淡出。',
    ),
  },
  {
    title: localized('Native scrolling', '原生滚动'),
    detail: localized(
      'Use the keyboard, wheel, scrollbar, or touch.',
      '可使用键盘、滚轮、滚动条或触控。',
    ),
  },
  {
    title: localized('Shared surface', '共享表面'),
    detail: localized(
      'Switch the material or stage background to compare the surface.',
      '切换材质或预览区背景，即可比较表面效果。',
    ),
  },
];

/** The editable ScrollArea specimen */
export const scrollArea = defineSpecimen<
  Pick<ScrollAreaProps, 'orientation' | 'maxHeight' | 'ariaLabel' | 'radius'>
>()({
  initialProps: {
    orientation: 'vertical',
    maxHeight: '14rem',
  },
  initialState: () => ({}),
  controls: {
    props: {
      orientation: {
        kind: 'select',
        label: localized('Orientation', '方向'),
        options: [
          { value: 'vertical', label: localized('Vertical', '垂直') },
          { value: 'horizontal', label: localized('Horizontal', '水平') },
          { value: 'both', label: localized('Both', '双向') },
        ],
      },
      maxHeight: { kind: 'text', label: localized('Max height', '最大高度') },
      radius,
      ariaLabel: { kind: 'text', label: localized('Accessible label', '无障碍标签') },
    },
  },
  render: ({ props, locale }) => {
    const title = localize(localized('Release notes', '发布说明'), locale);
    const horizontal = props.orientation === 'horizontal';
    return h(
      UiScrollArea,
      {
        ...props,
        ariaLabel: props.ariaLabel ?? title,
        class: 'mx-auto w-full max-w-96',
        'data-specimen-scroll-area': '',
      },
      {
        header: () =>
          h('div', { class: 'flex items-baseline justify-between gap-3' }, [
            h('span', { class: 'text-body-sm font-semibold text-primary' }, title),
            h(
              'span',
              { class: 'shrink-0 text-caption text-muted tabular-nums' },
              localize(
                localized(
                  `${scrollAreaChanges.length} changes`,
                  `${scrollAreaChanges.length} 项变更`,
                ),
                locale,
              ),
            ),
          ]),
        default: () =>
          h(
            'ol',
            {
              class: horizontal
                ? 'm-0 flex w-max list-none gap-3 p-0'
                : ['m-0 grid list-none gap-2 p-0', props.orientation === 'both' && 'min-w-120'],
              role: 'list',
              'data-contract-scroll-body': '',
            },
            scrollAreaChanges.map((change) =>
              h(
                'li',
                { key: change.title.en, class: ['grid gap-1 px-3 py-2', horizontal && 'w-48'] },
                [
                  h(
                    'strong',
                    { class: 'text-body-sm font-medium text-primary' },
                    localize(change.title, locale),
                  ),
                  h(
                    'span',
                    { class: 'text-body-sm text-secondary' },
                    localize(change.detail, locale),
                  ),
                ],
              ),
            ),
          ),
      },
    );
  },
});

const teamRows = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Systems', score: 98 },
  { id: 'grace', name: 'Grace Hopper', role: 'Compiler', score: 96 },
  { id: 'alan', name: 'Alan Turing', role: 'Research', score: 94 },
  { id: 'edsger', name: 'Edsger Dijkstra', role: 'Algorithms', score: 92 },
  { id: 'barbara', name: 'Barbara Liskov', role: 'Abstraction', score: 90 },
  { id: 'donald', name: 'Donald Knuth', role: 'Typography', score: 88 },
];

/** The editable DataTable specimen */
export const dataTable = defineSpecimen<
  Pick<DataTableProps, 'pageSize' | 'selectable' | 'stickyHeader' | 'caption' | 'emptyLabel'>,
  { selected: string[] }
>()({
  initialProps: {
    pageSize: 3,
    selectable: true,
    stickyHeader: true,
    caption: 'Core contributors',
    emptyLabel: 'No contributors',
  },
  initialState: () => ({ selected: [] }),
  controls: {
    props: {
      pageSize: { kind: 'number', label: localized('Page size', '每页行数'), min: 1, max: 6 },
      selectable: { kind: 'boolean', label: localized('Selectable', '可多选') },
      stickyHeader: { kind: 'boolean', label: localized('Sticky header', '吸顶表头') },
      caption: { kind: 'text', label: localized('Caption', '表格说明') },
      emptyLabel: { kind: 'text', label: localized('Empty label', '空状态文本') },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      'div',
      { class: 'mx-auto w-full max-w-container-lg' },
      h(UiDataTable, {
        ...props,
        rows: teamRows,
        columns: [
          { key: 'name', header: localize(localized('Name', '姓名'), locale), sortable: true },
          { key: 'role', header: localize(localized('Role', '方向'), locale), sortable: true },
          {
            key: 'score',
            header: localize(localized('Score', '评分'), locale),
            sortable: true,
            align: 'end',
          },
        ],
        rowKey: 'id',
        selectedKeys: state.selected,
        ariaLabel: localize(localized('Contributors', '贡献者'), locale),
        selectedLabel: localize(localized('selected', '已选择'), locale),
        selectAllLabel: localize(localized('Select all rows', '选择全部行'), locale),
        formatSelectRowLabel: (row) =>
          localize(localized(`Select ${row.name}`, `选择${row.name}`), locale),
        previousLabel: localize(localized('Previous page', '上一页'), locale),
        nextLabel: localize(localized('Next page', '下一页'), locale),
        formatPageLabel: (page, total) =>
          localize(localized(`Page ${page} of ${total}`, `第 ${page} 页，共 ${total} 页`), locale),
        'onUpdate:selectedKeys': (keys: string[]) => setState('selected', keys),
      }),
    ),
});

/** The editable DatePicker specimen */
export const datePicker = defineSpecimen<
  Pick<
    DatePickerProps,
    'disabled' | 'readonly' | 'min' | 'max' | 'placeholder' | 'locale' | 'radius'
  >,
  { value: string | null }
>()({
  initialProps: {
    disabled: false,
    readonly: false,
    min: '',
    max: '',
    placeholder: 'Select a date',
    locale: '',
  },
  initialState: () => ({ value: '2026-11-15' }),
  controls: {
    props: {
      disabled,
      readonly,
      min: { kind: 'text', label: localized('Minimum', '最早日期') },
      max: { kind: 'text', label: localized('Maximum', '最晚日期') },
      radius,
      placeholder: { kind: 'text', label: localized('Placeholder', '占位文本') },
      locale: { kind: 'text', label: localized('Locale', '区域') },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto w-full max-w-container-sm' }, [
      h(UiDatePicker, {
        ...props,
        locale: props.locale || localize(localized('en-US', 'zh-CN'), locale),
        modelValue: state.value,
        ariaLabel: localize(localized('Start date', '开始日期'), locale),
        previousMonthLabel: localize(localized('Previous month', '上个月'), locale),
        nextMonthLabel: localize(localized('Next month', '下个月'), locale),
        todayLabel: localize(localized('Today', '今天'), locale),
        name: 'specimen-date',
        yearLabel: localize(localized('Year', '年份'), locale),
        monthLabel: localize(localized('Month', '月份'), locale),
        clearLabel: localize(localized('Clear date', '清除日期'), locale),
        'onUpdate:modelValue': (value: string | null) => setState('value', value),
      }),
    ]),
});
