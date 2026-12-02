import { localized } from '../../content/playground-content';
import * as interactive from '../specimens/lab-interactive-specimens';
import type { LabSpecimen } from './lab-modules';

export const selectionSpecimens = [
  {
    id: 'forms-combobox',
    preview: interactive.combobox,
    label: localized('Combobox', '可搜索选择'),
    description: localized(
      'Single-select search field with filtering, custom values, and full keyboard control.',
      '单值可搜索选择，支持过滤、自定义值与完整键盘操作。',
    ),
    apiNames: ['UiCombobox'],
    tags: ['form', 'combobox', 'search', 'autocomplete', 'keyboard'],
    kind: 'component',
  },
  {
    id: 'forms-multiselect',
    preview: interactive.multiSelect,
    label: localized('Multi select', '多选'),
    description: localized(
      'Searchable multi-select with removable tags, selection limits, and clear-all.',
      '可搜索多选，支持标签移除、选择上限与一键清空。',
    ),
    apiNames: ['UiMultiSelect'],
    tags: ['form', 'multiselect', 'tags', 'search', 'limit'],
    kind: 'component',
  },
  {
    id: 'overlays-command',
    preview: interactive.command,
    label: localized('Command palette', '命令面板'),
    description: localized(
      'Modal command search with an animated panel, grouped results, shortcuts, and keyboard navigation.',
      '带开关动效的模态命令搜索，支持分组结果、快捷键与键盘导航。',
    ),
    apiNames: ['UiCommand'],
    tags: ['overlay', 'command', 'search', 'keyboard', 'shortcut'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
