import * as content from '../../catalogue/content/content-previews';
import { localized } from '../../content/playground-content';
import type { LabSpecimen } from './lab-modules';

export const contentSpecimens = [
  {
    id: 'content-code-block',
    preview: content.codeBlock,
    label: localized('Code block', '代码块'),
    description: localized(
      'GFM fenced code blocks with optional headers, line numbers, highlighted lines, diff states, and semantic syntax tokens.',
      'GFM 围栏代码块：支持标题栏、行号槽、重点高亮行、Diff 增删行与语义语法着色。',
    ),
    apiNames: [],
    tags: ['content', 'prose', 'markdown', 'gfm', 'code', 'diff', 'syntax'],
    kind: 'component',
    canvas: 'docs',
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
      'Multi-variant horizontal rules and labeled dividers adapting across Solid, Frosted, Aurora Glass, and forced colors.',
      '多变体水平分隔线与文字标签分隔线，自适应实体、磨砂、极光玻璃与高对比模式。',
    ),
    apiNames: [],
    tags: ['content', 'prose', 'divider', 'hr', 'rule', 'separator'],
    kind: 'component',
    canvas: 'docs',
  },
] as const satisfies readonly LabSpecimen[];
