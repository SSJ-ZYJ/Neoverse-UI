import * as content from '../../catalogue/content/content-previews';
import { localized } from '../../content/playground-content';
import type { LabSpecimen } from './lab-modules';

export const contentSpecimens = [
  {
    id: 'content-code-block',
    preview: content.codeBlock,
    label: localized('Code block', '代码块'),
    description: localized(
      'Switch languages in an editable code block, alongside fenced Markdown examples with line numbers, highlights, and diffs.',
      '在可编辑代码块中切换语言，并查看带行号、高亮行和差异标记的 Markdown 围栏代码示例。',
    ),
    apiNames: ['UiCodeBlock'],
    tags: ['content', 'prose', 'markdown', 'gfm', 'code', 'diff', 'syntax', 'language', 'copy'],
    kind: 'component',
    canvas: 'stage',
  },
  {
    id: 'content-callout',
    preview: content.callout,
    label: localized('Callout & alerts', '提示块与引用'),
    description: localized(
      'GitHub Flavored Markdown alerts ([!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION]) alongside neutral blockquotes.',
      'GitHub 风格 Markdown 语义提示块（[!NOTE]、[!TIP]、[!IMPORTANT]、[!WARNING]、[!CAUTION]）与中性引用对比。',
    ),
    apiNames: [],
    tags: ['content', 'prose', 'markdown', 'gfm', 'callout', 'alert', 'note', 'quote'],
    kind: 'component',
    canvas: 'docs',
  },
  {
    id: 'content-divider',
    preview: content.divider,
    label: localized('Divider', '分隔线'),
    description: localized(
      'Horizontal and vertical separators with editable variants and label alignment, alongside the Markdown horizontal rules.',
      '可编辑变体和标签对齐的水平与垂直分隔线，以及 Markdown 水平分隔线示例。',
    ),
    apiNames: ['UiDivider'],
    tags: ['content', 'prose', 'divider', 'hr', 'rule', 'separator'],
    kind: 'component',
    canvas: 'stage',
  },
] as const satisfies readonly LabSpecimen[];
