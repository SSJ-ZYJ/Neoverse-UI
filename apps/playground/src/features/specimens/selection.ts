import {
  type ComboboxProps,
  type CommandProps,
  type MultiSelectProps,
  UiButton,
  UiCombobox,
  UiCommand,
  UiMultiSelect,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { localize, localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { disabled, radius } from './shared';

const disciplineOptions = [
  {
    value: 'design',
    label: 'Design',
    description: 'Visual systems, typography and color',
    keywords: ['ui', 'visual'],
  },
  {
    value: 'motion',
    label: 'Motion',
    description: 'Timing, easing and spatial continuity',
    keywords: ['animation', 'transition'],
  },
  {
    value: 'engineering',
    label: 'Engineering',
    description: 'Implementation and performance',
    keywords: ['code', 'performance'],
  },
  {
    value: 'research',
    label: 'Research',
    description: 'Evidence, interviews and synthesis',
    keywords: ['discovery', 'insight'],
  },
] as const;

const readonly = { kind: 'boolean', label: localized('Read-only', '只读') } as const;
const validation = {
  kind: 'select' as const,
  label: localized('Validation', '校验'),
  options: [
    { value: 'none', label: localized('None', '无') },
    { value: 'error', label: localized('Error', '错误') },
    { value: 'warning', label: localized('Warning', '警告') },
    { value: 'success', label: localized('Success', '成功') },
  ] as const,
};

/** The editable Combobox specimen */
export const combobox = defineSpecimen<
  Pick<
    ComboboxProps,
    'disabled' | 'readonly' | 'allowCustom' | 'validation' | 'placeholder' | 'radius'
  >,
  { value: string }
>()({
  initialProps: {
    disabled: false,
    readonly: false,
    allowCustom: true,
    validation: 'none',
    placeholder: 'Choose a discipline',
  },
  initialState: () => ({ value: 'design' }),
  controls: {
    props: {
      disabled,
      readonly,
      allowCustom: { kind: 'boolean', label: localized('Custom value', '自定义值') },
      validation,
      radius,
      placeholder: { kind: 'text', label: localized('Placeholder', '占位文本') },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto w-full max-w-container-sm' }, [
      h(UiCombobox, {
        ...props,
        options: [...disciplineOptions],
        modelValue: state.value,
        ariaLabel: localize(localized('Discipline', '学科'), locale),
        emptyLabel: localize(localized('No matching disciplines', '没有匹配的学科'), locale),
        toggleLabel: localize(localized('Toggle options', '切换选项'), locale),
        'onUpdate:modelValue': (value: string | number | null) =>
          setState('value', String(value ?? '')),
      }),
    ]),
});

/** The editable MultiSelect specimen */
export const multiSelect = defineSpecimen<
  Pick<
    MultiSelectProps,
    'disabled' | 'readonly' | 'maxSelected' | 'validation' | 'placeholder' | 'radius'
  >,
  { values: string[] }
>()({
  initialProps: {
    disabled: false,
    readonly: false,
    maxSelected: 0,
    validation: 'none',
    placeholder: 'Add disciplines',
  },
  initialState: () => ({ values: ['design', 'motion'] }),
  controls: {
    props: {
      disabled,
      readonly,
      maxSelected: {
        kind: 'number',
        label: localized('Max selected', '最多选择'),
        min: 0,
        max: 4,
      },
      validation,
      radius,
      placeholder: { kind: 'text', label: localized('Placeholder', '占位文本') },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto w-full max-w-container-sm' }, [
      h(UiMultiSelect, {
        ...props,
        options: [...disciplineOptions],
        modelValue: state.values,
        ariaLabel: localize(localized('Disciplines', '学科'), locale),
        emptyLabel: localize(localized('No matching disciplines', '没有匹配的学科'), locale),
        clearLabel: localize(localized('Clear selection', '清空选择'), locale),
        removeLabel: localize(localized('Remove', '移除'), locale),
        toggleLabel: localize(localized('Toggle options', '切换选项'), locale),
        'onUpdate:modelValue': (values: Array<string | number>) =>
          setState('values', values.map(String)),
      }),
    ]),
});

/** The editable Command specimen */
export const command = defineSpecimen<
  Pick<CommandProps, 'placeholder' | 'emptyLabel'>,
  { open: boolean; last: string }
>()({
  initialProps: {
    placeholder: 'Type a command or search',
    emptyLabel: 'No matching commands',
  },
  initialState: () => ({ open: false, last: '' }),
  controls: {
    props: {
      placeholder: { kind: 'text', label: localized('Placeholder', '占位文本') },
      emptyLabel: { kind: 'text', label: localized('Empty label', '空状态文本') },
    },
  },
  render: ({ props, state, setState, locale }) => {
    const items = [
      {
        id: 'open-settings',
        label: localize(localized('Open settings', '打开设置'), locale),
        description: localize(localized('Workspace preferences', '工作区偏好'), locale),
        group: localize(localized('Navigate', '导航'), locale),
        shortcut: 'G S',
      },
      {
        id: 'toggle-theme',
        label: localize(localized('Toggle theme', '切换主题'), locale),
        description: localize(localized('Switch light and dark', '在浅色与深色间切换'), locale),
        group: localize(localized('Appearance', '外观'), locale),
        shortcut: 'T T',
      },
      {
        id: 'copy-link',
        label: localize(localized('Copy link', '复制链接'), locale),
        description: localize(localized('Copy the current page URL', '复制当前页面地址'), locale),
        group: localize(localized('Actions', '操作'), locale),
        shortcut: '⌘ L',
      },
      {
        id: 'search-docs',
        label: localize(localized('Search docs', '搜索文档'), locale),
        group: localize(localized('Navigate', '导航'), locale),
        shortcut: '/',
      },
    ];
    return h(
      'div',
      { class: 'mx-auto grid w-full max-w-container-sm justify-items-center gap-4' },
      [
        h(
          UiButton,
          {
            type: 'button',
            variant: 'secondary',
            'data-contract-command-trigger': '',
            onClick: () => setState('open', true),
          },
          () => localize(localized('Open command palette', '打开命令面板'), locale),
        ),
        state.last
          ? h(
              'p',
              { class: 'm-0 text-body-sm text-secondary', 'data-contract-command-selection': '' },
              `${localize(localized('Selected', '已选择'), locale)}: ${state.last}`,
            )
          : null,
        h(UiCommand, {
          ...props,
          items,
          open: state.open,
          ariaLabel: localize(localized('Command palette', '命令面板'), locale),
          closeLabel: localize(localized('Close command palette', '关闭命令面板'), locale),
          'onUpdate:open': (value: boolean) => setState('open', value),
          onSelect: (item: { label: string }) => setState('last', item.label),
        }),
      ],
    );
  },
});
