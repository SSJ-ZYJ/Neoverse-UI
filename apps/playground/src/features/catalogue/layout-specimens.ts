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
      'Bounded scroll port with sticky header and edge shadows that follow the scroll position.',
      '有界滚动区域，带吸顶头部与随滚动位置出现的边缘阴影。',
    ),
    apiNames: ['UiScrollArea'],
    tags: ['surface', 'scroll', 'sticky', 'shadow'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
