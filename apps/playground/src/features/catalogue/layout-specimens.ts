import { localized } from '../../content/playground-content';
import * as interactive from '../specimens/lab-interactive-specimens';
import type { LabSpecimen } from './lab-modules';

export const layoutSpecimens = [
  {
    id: 'data-display-data-table',
    preview: interactive.dataTable,
    label: localized('Data table', '数据表格'),
    description: localized(
      'Sortable, selectable, paginated data with a sticky header and shared table surface.',
      '支持排序、多选、分页、吸顶表头与共享表格表面的数据表格。',
    ),
    apiNames: ['UiDataTable'],
    tags: ['display', 'table', 'sort', 'pagination', 'selection'],
    kind: 'component',
  },
  {
    id: 'forms-date-picker',
    preview: interactive.datePicker,
    label: localized('Date picker', '日期选择'),
    description: localized(
      'Calendar selection with month navigation, range limits, keyboard movement, and clear.',
      '日历选择，支持月份切换、范围限制、键盘移动与清除。',
    ),
    apiNames: ['UiDatePicker'],
    tags: ['form', 'date', 'calendar', 'keyboard', 'range'],
    kind: 'component',
  },
  {
    id: 'forms-time-picker',
    preview: interactive.timePicker,
    label: localized('Time picker', '时间选择'),
    description: localized(
      'Type a 24-hour time or adjust the hour and minute wheels before confirming.',
      '输入 24 小时制时间，或滚动选择小时和分钟后确认。',
    ),
    apiNames: ['UiTimePicker'],
    tags: ['form', 'time', 'wheel', 'keyboard'],
    kind: 'component',
  },
  {
    id: 'navigation-sidebar',
    preview: interactive.sidebar,
    label: localized('Sidebar', '侧边栏'),
    description: localized(
      'Collapsible navigation shell with header, grouped navigation, and footer actions.',
      '可折叠导航外壳，包含头部、导航分组与底部操作。',
    ),
    apiNames: ['UiSidebar'],
    tags: ['navigation', 'sidebar', 'collapse', 'shell'],
    kind: 'component',
  },
  {
    id: 'surfaces-scroll-area',
    preview: interactive.scrollArea,
    label: localized('Scroll area', '滚动区域'),
    description: localized(
      'Material-aware panel with a full-width header and overflow cues around the scrolling content.',
      '外框跟随当前材质，标题贯穿全宽，内容未滚完的边缘会显示提示。',
    ),
    apiNames: ['UiScrollArea'],
    tags: ['surface', 'scroll', 'header', 'shadow'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
