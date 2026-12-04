import { localized } from '../../content/playground-content';
import * as interactive from '../specimens/lab-interactive-specimens';
import type { LabSpecimen } from './lab-modules';

export const expansionSpecimens = [
  {
    id: 'forms-slider',
    preview: interactive.slider,
    label: localized('Slider', '滑块'),
    description: localized(
      'Single value and range selection with step quantization, ticks, keyboard control, and a live readout.',
      '单值与范围选择，支持步长量化、刻度、键盘操作与实时数值提示。',
    ),
    apiNames: ['UiSlider'],
    tags: ['form', 'slider', 'range', 'control', 'keyboard'],
    kind: 'component',
  },
  {
    id: 'forms-number-input',
    preview: interactive.numberInput,
    label: localized('Number input', '数值输入'),
    description: localized(
      'Stepped numeric entry with precision, bounds, and invalid draft recovery on commit.',
      '带步进、精度、上下限与非法草稿回退的数值输入。',
    ),
    apiNames: ['UiNumberInput'],
    tags: ['form', 'number', 'stepper', 'precision', 'control'],
    kind: 'component',
  },
  {
    id: 'forms-input-group',
    preview: interactive.inputGroup,
    label: localized('Input group', '输入组'),
    description: localized(
      'Prefix, control, and suffix composition that keeps each child’s own form contract.',
      '前缀、控件与后缀组合，子控件保留各自的表单契约。',
    ),
    apiNames: ['UiInputGroup'],
    tags: ['form', 'group', 'addon', 'prefix', 'suffix'],
    kind: 'component',
  },
  {
    id: 'forms-otp-input',
    preview: interactive.otpInput,
    label: localized('OTP input', '验证码输入'),
    description: localized(
      'Length-aware one-time code entry with paste distribution, focus movement, and mobile autofill.',
      '可配置长度的验证码输入，支持粘贴分发、焦点移动与移动端自动填充。',
    ),
    apiNames: ['UiOTPInput'],
    tags: ['form', 'otp', 'code', 'paste', 'autofill'],
    kind: 'component',
  },
  {
    id: 'status-feedback-progress',
    preview: interactive.progress,
    label: localized('Progress', '进度'),
    description: localized(
      'Linear and circular progress with determinate, indeterminate, tonal, and reduced-motion states.',
      '线性与环形进度，覆盖确定、不确定、色调与减少动效状态。',
    ),
    apiNames: ['UiProgress'],
    tags: ['feedback', 'progress', 'loading', 'circular', 'indeterminate'],
    kind: 'component',
  },
  {
    id: 'status-feedback-spinner',
    preview: interactive.spinner,
    label: localized('Spinner', '加载指示'),
    description: localized(
      'Inline and block loading indicator with size control and an announced status label.',
      '内联与块级加载指示，支持尺寸控制与可播报状态标签。',
    ),
    apiNames: ['UiSpinner'],
    tags: ['feedback', 'loading', 'spinner', 'status'],
    kind: 'component',
  },
  {
    id: 'status-feedback-tag',
    preview: interactive.tag,
    label: localized('Tag', '标签'),
    description: localized(
      'Selectable and removable tags that reuse Badge color roles without duplicating status semantics.',
      '可选中与可移除标签，复用 Badge 色彩角色而不重复状态语义。',
    ),
    apiNames: ['UiTag'],
    tags: ['display', 'tag', 'chip', 'selection', 'removal'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
