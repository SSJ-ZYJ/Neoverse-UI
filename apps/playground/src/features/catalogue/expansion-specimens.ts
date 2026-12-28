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
      'Enter a whole seat count from 0 to 24. Invalid drafts stay visible until corrected or reset.',
      '输入 0 至 24 之间的整数席位数。无效草稿会保留到修正或重置为止。',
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
      'Five loading styles with inline or block layout, adjustable size and an announced label.',
      '五种加载样式，支持行内或块级布局、尺寸调整和状态播报。',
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
  {
    id: 'data-display-tree',
    preview: interactive.tree,
    label: localized('Tree', '树形控件'),
    description: localized(
      'Multi-level hierarchical tree with expand/collapse, single or multi selection, guide lines, and WAI-ARIA keyboard navigation.',
      '多级层级树形结构，支持展开收起、单选或多选、层级引导线与 WAI-ARIA 键盘导航。',
    ),
    apiNames: ['UiTree'],
    tags: ['display', 'navigation', 'tree', 'hierarchy', 'keyboard'],
    kind: 'component',
  },
  {
    id: 'data-display-carousel',
    preview: interactive.carousel,
    label: localized('Carousel', '轮播'),
    description: localized(
      'CSS scroll-snap carousel for images and cards with touch swipe, keyboard navigation, indicators, and reduced-motion autoplay guards.',
      '基于 CSS scroll-snap 的图片与内容轮播，支持触摸滑动、键盘导航、分页指示与减少动效自动暂停。',
    ),
    apiNames: ['UiCarousel'],
    tags: ['display', 'carousel', 'media', 'touch', 'slides'],
    kind: 'component',
  },
  {
    id: 'forms-file-upload',
    preview: interactive.fileUpload,
    label: localized('File upload', '文件上传'),
    description: localized(
      'File selection, drag-and-drop dropzone, client-side validation, and upload progress/error list with consumer-owned transport.',
      '文件选择、拖拽投放区、本地校验以及状态与进度列表，实际上传传输由消费端负责。',
    ),
    apiNames: ['UiFileUpload'],
    tags: ['form', 'upload', 'files', 'dropzone', 'validation'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
