import { localized } from '../../content/playground-content';
import * as interactive from '../specimens/lab-interactive-specimens';
import type { LabSpecimen } from './lab-modules';

export const readingSpecimens = [
  {
    id: 'data-display-prose',
    preview: interactive.prose,
    label: localized('Prose', '正文排版'),
    description: localized(
      'Reading typography with measure control over the shared prose recipe.',
      '复用共享正文配方，并提供阅读行宽控制。',
    ),
    apiNames: ['UiProse'],
    tags: ['display', 'prose', 'typography', 'reading', 'measure'],
    kind: 'component',
  },
  {
    id: 'navigation-toc',
    preview: interactive.tableOfContents,
    label: localized('Table of contents', '目录'),
    description: localized(
      'Compare minimal, bulleted, and numbered outlines that follow the same reading position.',
      '对照简约、圆点和编号目录，观察当前项随同一阅读位置更新。',
    ),
    apiNames: ['UiTableOfContents'],
    tags: ['navigation', 'toc', 'scroll-spy', 'anchor'],
    kind: 'component',
  },
  {
    id: 'overlays-hover-card',
    preview: interactive.hoverCard,
    label: localized('Hover card', '悬浮卡'),
    description: localized(
      'Delayed contextual content with keyboard focus, Escape dismissal, and shared overlay positioning.',
      '带延迟、键盘焦点、Esc 关闭与共享定位的上下文浮层。',
    ),
    apiNames: ['UiHoverCard'],
    tags: ['overlay', 'hover', 'context', 'focus'],
    kind: 'component',
  },
  {
    id: 'overlays-image-preview',
    preview: interactive.imagePreview,
    label: localized('Image preview', '图片预览'),
    description: localized(
      'Full-screen image viewer with animated opening, closing, and zoom; supports pan, wheel, pinch, and keyboard input.',
      '全屏图片查看器，打开、关闭与缩放带动效，支持拖拽、滚轮、双指手势与键盘。',
    ),
    apiNames: ['UiImagePreview'],
    tags: ['overlay', 'image', 'zoom', 'pan', 'viewer'],
    kind: 'component',
  },
] as const satisfies readonly LabSpecimen[];
