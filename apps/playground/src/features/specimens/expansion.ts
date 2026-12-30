import {
  type InputGroupProps,
  type NumberInputProps,
  type OTPInputProps,
  type ProgressProps,
  type ProgressTone,
  type ProgressVariant,
  type SliderProps,
  type SpinnerProps,
  type TagProps,
  UiButton,
  UiInput,
  UiInputGroup,
  UiNumberInput,
  UiOTPInput,
  UiProgress,
  UiSlider,
  UiSpinner,
  UiTag,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { localize, localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import {
  disabled,
  radius,
  sizeLabel,
  sizeOptions,
  statusVariantOptions,
  validationOptions,
} from './shared';

const readonly = { kind: 'boolean', label: localized('Read-only', '只读') } as const;
const orientationLabel = localized('Orientation', '方向');
const valueLabel = localized('Value', '数值');

const orientationOptions = [
  { value: 'horizontal', label: localized('Horizontal', '水平') },
  { value: 'vertical', label: localized('Vertical', '垂直') },
] as const;

/** The editable Slider specimen */
export const slider = defineSpecimen<
  Pick<SliderProps, 'disabled' | 'readonly' | 'showTicks' | 'showValue' | 'orientation'>,
  { range: boolean; single: number; start: number; end: number }
>()({
  initialProps: {
    disabled: false,
    readonly: false,
    showTicks: true,
    showValue: true,
    orientation: 'horizontal',
  },
  initialState: () => ({ range: false, single: 42, start: 24, end: 72 }),
  controls: {
    props: {
      disabled,
      readonly,
      showTicks: { kind: 'boolean', label: localized('Ticks', '刻度') },
      showValue: { kind: 'boolean', label: localized('Value readout', '数值提示') },
      orientation: { kind: 'select', label: orientationLabel, options: orientationOptions },
    },
    state: {
      range: { kind: 'boolean', label: localized('Range', '范围选择') },
      single: { kind: 'number', label: valueLabel, min: 0, max: 100 },
      start: { kind: 'number', label: localized('Range start', '范围起点'), min: 0, max: 100 },
      end: { kind: 'number', label: localized('Range end', '范围终点'), min: 0, max: 100 },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto grid w-full max-w-container-sm gap-6' }, [
      h(UiSlider, {
        ...props,
        label: localize(localized('Visible range', '可视范围'), locale),
        ariaLabel: localize(localized('Visible range', '可视范围'), locale),
        modelValue: state.range ? [state.start, state.end] : state.single,
        'onUpdate:modelValue': (value: number | [number, number]) => {
          if (Array.isArray(value)) {
            setState('start', value[0]);
            setState('end', value[1]);
          } else {
            setState('single', value);
          }
        },
      }),
    ]),
});

/** The editable NumberInput specimen */
export const numberInput = defineSpecimen<
  Pick<NumberInputProps, 'disabled' | 'readonly' | 'validation' | 'precision' | 'radius'>,
  { value: number | null; draft: string }
>()({
  initialProps: { disabled: false, readonly: false, precision: 0 },
  initialState: () => ({ value: 3, draft: '3' }),
  controls: {
    props: {
      disabled,
      readonly,
      validation: {
        kind: 'select',
        label: localized('Validation', '校验'),
        options: validationOptions,
      },
      precision: {
        kind: 'number',
        label: localized('Precision', '精度'),
        min: 0,
        max: 3,
      },
      radius,
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      'div',
      { class: 'mx-auto grid w-full max-w-container-sm gap-3', 'data-contract-number': '' },
      [
        h(UiNumberInput, {
          ...props,
          precision: Number(props.precision ?? 0),
          min: 0,
          max: 24,
          step: 1,
          modelValue: state.value,
          draft: state.draft,
          validateDraft: (raw: string) => /^\d+(?:\.0+)?$/.test(raw),
          'onUpdate:draft': (raw: string) => setState('draft', raw),
          'onUpdate:modelValue': (value: number | null) => setState('value', value),
          ariaLabel: localize(localized('Seat count', '席位数量'), locale),
        }),
        h('div', { class: 'flex items-center justify-between gap-3' }, [
          h(
            'output',
            state.value ??
              localize(localized('Enter 0–24 whole seats', '请输入 0–24 的整数'), locale),
          ),
          h(
            UiButton,
            {
              size: 'sm',
              variant: 'secondary',
              'data-contract-number-reset': '',
              onClick: () => {
                setState('draft', '3');
                setState('value', 3);
              },
            },
            () => localize(localized('Reset', '重置'), locale),
          ),
        ]),
      ],
    ),
});

const progressVariantOptions = [
  { value: 'linear', label: localized('Linear', '线性') },
  { value: 'circular', label: localized('Circular', '环形') },
] as const;
const progressToneOptions: Array<{ value: ProgressTone; label: ReturnType<typeof localized> }> = [
  { value: 'accent', label: localized('Accent', '强调') },
  { value: 'success', label: localized('Success', '成功') },
  { value: 'warning', label: localized('Warning', '警告') },
  { value: 'danger', label: localized('Danger', '危险') },
];

/** The editable Progress specimen */
export const progress = defineSpecimen<
  Pick<ProgressProps, 'variant' | 'tone' | 'size' | 'indeterminate' | 'showValue'>,
  { value: number }
>()({
  initialProps: {
    variant: 'linear',
    tone: 'accent',
    size: 'md',
    indeterminate: false,
    showValue: true,
  },
  initialState: () => ({ value: 64 }),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: localized('Shape', '形态'),
        options: progressVariantOptions,
      },
      tone: { kind: 'select', label: localized('Tone', '色调'), options: progressToneOptions },
      size: { kind: 'select', label: sizeLabel, options: sizeOptions },
      indeterminate: { kind: 'boolean', label: localized('Indeterminate', '不确定') },
      showValue: { kind: 'boolean', label: localized('Value readout', '数值提示') },
    },
    state: { value: { kind: 'number', editor: 'slider', label: valueLabel, min: 0, max: 100 } },
  },
  stateDisabled: (props) => props.indeterminate === true,
  render: ({ props, state, locale }) =>
    h('div', { class: 'w-full max-w-container-sm' }, [
      h(UiProgress, {
        ...props,
        variant: props.variant as ProgressVariant,
        value: state.value,
        label: localize(localized('Build progress', '构建进度'), locale),
        ariaLabel: localize(localized('Build progress', '构建进度'), locale),
      }),
    ]),
});

const spinnerColors = [
  { value: 'default', label: localized('Theme default', '主题默认') },
  ...statusVariantOptions.filter((option) => option.value !== 'neutral'),
  { value: 'custom', label: localized('Custom', '自定义') },
] as const;

/** The editable Spinner specimen */
export const spinner = defineSpecimen<
  Omit<SpinnerProps, 'ariaLabel' | 'color' | 'labelColor'> & {
    palette: (typeof spinnerColors)[number]['value'];
  },
  { color: string; labelColor: string }
>()({
  initialProps: {
    variant: 'ring',
    size: 'md',
    block: false,
    label: 'Loading projects',
    palette: 'default',
    duration: 900,
  },
  initialState: () => ({ color: '', labelColor: '' }),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: localized('Style', '样式'),
        options: [
          { value: 'ring', label: localized('Ring', '圆环') },
          { value: 'dots', label: localized('Dots', '跳点') },
          { value: 'bars', label: localized('Bars', '波形') },
          { value: 'ripple', label: localized('Ripple', '涟漪') },
          { value: 'orbit', label: localized('Orbit', '轨道') },
        ],
      },
      size: { kind: 'select', label: sizeLabel, options: sizeOptions },
      block: { kind: 'boolean', label: localized('Fill row', '占满整行') },
      label: { kind: 'text', label: localized('Label', '标签') },
      palette: { kind: 'select', label: localized('Palette', '配色'), options: spinnerColors },
      duration: {
        kind: 'number',
        editor: 'slider',
        label: localized('Cycle (ms)', '周期（毫秒）'),
        min: 300,
        max: 3000,
        step: 100,
      },
    },
    state: {
      color: { kind: 'text', label: localized('Glyph color (CSS)', '图形颜色（CSS）') },
      labelColor: { kind: 'text', label: localized('Label color (CSS)', '文字颜色（CSS）') },
    },
  },
  stateVisible: (props) => props.palette === 'custom',
  render: ({ props: { palette = 'default', ...props }, state }) => {
    const ink = palette === 'default' ? '' : `var(--neoverse-effect-status-${palette}-text)`;
    return h(
      'div',
      {
        class: 'mx-auto grid w-full max-w-container-sm place-items-center',
        'data-specimen-spinner': '',
      },
      [
        h(UiSpinner, {
          ...props,
          color: palette === 'custom' ? state.color : ink,
          labelColor: palette === 'custom' ? state.labelColor : ink,
          onVnodeUpdated(current, previous) {
            if (current.props?.block === previous?.props?.block) return;
            const element = current.el;
            if (!(element instanceof HTMLElement)) return;
            const outline = '1px dashed var(--neoverse-color-accent-primary)';
            element.animate(
              [
                { outline, outlineOffset: '4px' },
                { outline, outlineOffset: '4px', offset: 0.8 },
                { outline: '1px dashed transparent', outlineOffset: '4px' },
              ],
              {
                duration: 1500,
                easing: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'steps(1, end)'
                  : 'linear',
              },
            );
          },
        }),
      ],
    );
  },
});

/** The editable Tag specimen */
export const tag = defineSpecimen<
  Pick<TagProps, 'variant' | 'size' | 'interactive' | 'removable' | 'disabled' | 'radius'>,
  { selected: boolean; removed: boolean }
>()({
  initialProps: {
    variant: 'neutral',
    size: 'md',
    interactive: true,
    removable: true,
    disabled: false,
  },
  initialState: () => ({ selected: false, removed: false }),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: localized('Variant', '变体'),
        options: [
          { value: 'neutral', label: localized('Neutral', '中性') },
          { value: 'info', label: localized('Info', '信息') },
          { value: 'success', label: localized('Success', '成功') },
          { value: 'warning', label: localized('Warning', '警告') },
          { value: 'danger', label: localized('Danger', '危险') },
        ] as const,
      },
      size: { kind: 'select', label: sizeLabel, options: sizeOptions },
      radius,
      interactive: { kind: 'boolean', label: localized('Selectable', '可选中') },
      removable: { kind: 'boolean', label: localized('Removable', '可移除') },
      disabled,
    },
    state: { selected: { kind: 'boolean', label: localized('Selected', '已选中') } },
  },
  stateVisible: (props) => props.interactive === true,
  render: ({ props, state, setState, locale }) =>
    h(
      'div',
      {
        class: 'mx-auto flex w-full max-w-container-sm flex-wrap items-center justify-center gap-3',
      },
      [
        state.removed
          ? h(
              UiButton,
              {
                size: 'sm',
                variant: 'ghost',
                type: 'button',
                class: 'nv-appear',
                'data-neoverse-motion': 'fade',
                onClick: () => setState('removed', false),
              },
              () => localize(localized('Restore tag', '恢复标签'), locale),
            )
          : h(
              UiTag,
              {
                ...props,
                class: 'nv-appear',
                'data-neoverse-motion': 'fade',
                selected: state.selected,
                removeLabel: localize(localized('Remove tag', '移除标签'), locale),
                'onUpdate:selected': (value: boolean) => setState('selected', value),
                onRemove: () => setState('removed', true),
              },
              () => localize(localized('Design', '设计'), locale),
            ),
      ],
    ),
});

/** The editable InputGroup specimen */
export const inputGroup = defineSpecimen<
  Pick<InputGroupProps, 'disabled' | 'validation' | 'radius'>,
  { value: string }
>()({
  initialProps: { disabled: false },
  initialState: () => ({ value: 'neoverse' }),
  controls: {
    props: {
      disabled,
      radius,
      validation: {
        kind: 'select',
        label: localized('Validation', '校验'),
        options: validationOptions,
      },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      UiInputGroup,
      {
        ...props,
        class: 'mx-auto max-w-container-sm',
        ariaLabel: localize(localized('Project address', '项目地址'), locale),
      },
      {
        prefix: () => h('span', { class: 'text-caption text-muted' }, 'https://'),
        default: () =>
          h(UiInput, {
            modelValue: state.value,
            'onUpdate:modelValue': (value: string) => setState('value', value),
            ariaLabel: localize(localized('Project name', '项目名称'), locale),
          }),
        suffix: () => h('span', { class: 'text-caption text-muted' }, '.dev'),
      },
    ),
});

/** The editable OTPInput specimen */
export const otpInput = defineSpecimen<
  Pick<
    OTPInputProps,
    'length' | 'mode' | 'groupSize' | 'separator' | 'disabled' | 'readonly' | 'radius'
  >,
  { value: string }
>()({
  initialProps: {
    length: 6,
    mode: 'numeric',
    groupSize: 3,
    separator: '-',
    disabled: false,
    readonly: false,
  },
  initialState: () => ({ value: '' }),
  controls: {
    props: {
      length: { kind: 'number', label: localized('Length', '长度'), min: 4, max: 8 },
      mode: {
        kind: 'select',
        label: localized('Mode', '模式'),
        options: [
          { value: 'numeric', label: localized('Numeric', '数字') },
          { value: 'alphanumeric', label: localized('Alphanumeric', '字母数字') },
        ],
      },
      groupSize: {
        kind: 'number',
        label: localized('Group size', '分组长度'),
        min: 0,
        max: 6,
      },
      separator: { kind: 'text', label: localized('Separator', '分隔符') },
      radius,
      disabled,
      readonly,
    },
    state: { value: { kind: 'text', label: localized('Code', '验证码') } },
  },
  stateDisabled: (props) => props.disabled === true || props.readonly === true,
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto grid w-full max-w-container-sm justify-items-center gap-3' }, [
      h(UiOTPInput, {
        ...props,
        length: Number(props.length ?? 6),
        groupSize: Number(props.groupSize ?? 0),
        modelValue: state.value,
        'onUpdate:modelValue': (value: string) => setState('value', value),
        ariaLabel: localize(localized('Access code', '访问验证码'), locale),
      }),
    ]),
});
