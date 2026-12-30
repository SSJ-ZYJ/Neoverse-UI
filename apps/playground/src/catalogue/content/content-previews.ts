import {
  type CodeBlockProps,
  type CodeBlockVariant,
  type DividerProps,
  UiCodeBlock,
} from '@neoverse-ui/vue';
import { h, type VNode } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { type Locale, localize, localized } from '../../content/playground-content';
import { defineSpecimen } from '../../features/specimens/lab-specimen-config';
import HighlightedSource from '../../features/usage/HighlightedSource.vue';

const CalloutExample = lazyComponent(() => import('./CalloutExample.vue'));
const CodeBlockExample = lazyComponent(() => import('./CodeBlockExample.vue'));
const DividerExample = lazyComponent(() => import('./DividerExample.vue'));

const codeVariants = [
  {
    language: 'ts',
    label: 'TypeScript',
    code: [
      'export function countWords(text: string): number {',
      '  const words = text.trim().split(/\\s+/);',
      '  return words.filter(Boolean).length;',
      '}',
      '',
      "console.log(countWords('One shared vocabulary'));",
      '',
      'const samples = [',
      "  'Build with shared tokens',",
      "  'Keep component behavior consistent',",
      "  'Make examples easy to read',",
      '];',
      '',
      'for (const sample of samples) {',
      '  console.log(countWords(sample), sample);',
      '}',
    ].join('\n'),
  },
  {
    language: 'py',
    label: 'Python',
    code: [
      'def count_words(text: str) -> int:',
      '    words = text.split()',
      '    return len(words)',
      '',
      '',
      'print(count_words("One shared vocabulary"))',
    ].join('\n'),
  },
  {
    language: 'bash',
    label: 'Bash',
    code: [
      'count_words() {',
      '  printf "%s\\n" "$1" | wc -w',
      '}',
      '',
      "count_words 'One shared vocabulary'",
    ].join('\n'),
  },
] as const;

export const codeBlock = withPreload(
  defineSpecimen<
    Pick<
      CodeBlockProps,
      'appearance' | 'showLineNumbers' | 'wrap' | 'collapsible' | 'copyable' | 'title' | 'language'
    >,
    { highlightLine: number; multipleLanguages: boolean }
  >()({
    initialProps: {
      appearance: 'stacked',
      showLineNumbers: true,
      wrap: false,
      collapsible: true,
      copyable: true,
      title: 'Count words',
      language: 'ts',
    },
    initialState: () => ({ highlightLine: 3, multipleLanguages: true }),
    controls: {
      props: {
        appearance: {
          kind: 'select',
          label: localized('Language tabs', '语言标签'),
          group: 'appearance',
          options: [
            { value: 'inline', label: localized('Inline', '行内') },
            { value: 'stacked', label: localized('Stacked', '分层') },
          ],
        },
        showLineNumbers: { kind: 'boolean', label: localized('Line numbers', '行号') },
        wrap: { kind: 'boolean', label: localized('Wrap lines', '换行') },
        collapsible: { kind: 'boolean', label: localized('Collapsible', '可折叠') },
        copyable: { kind: 'boolean', label: localized('Copyable', '可复制') },
        title: { kind: 'text', label: localized('Title', '标题') },
        language: { kind: 'text', label: localized('Single language badge', '单语言标识') },
      },
      state: {
        multipleLanguages: {
          kind: 'boolean',
          label: localized('Show language switch', '显示语言切换'),
        },
        highlightLine: {
          kind: 'number',
          label: localized('Highlighted line', '高亮行'),
          min: 0,
          max: 6,
        },
      },
    },
    render: ({ props, state, locale }) =>
      h('div', { class: 'mx-auto grid w-full max-w-container-lg min-w-0 gap-8' }, [
        h('section', { class: 'grid min-w-0 gap-2' }, [
          h(
            'h3',
            { class: 'm-0 text-title-sm font-title text-primary' },
            localize(localized('Switch languages', '切换语言'), locale),
          ),
          h(
            UiCodeBlock,
            {
              ...props,
              'data-specimen-code-block': '',
              code: codeVariants[0].code,
              variants: state.multipleLanguages ? codeVariants : [],
              languageLabel: localize(localized('Code language', '代码语言'), locale),
              copyLabel: localize(localized('Copy code', '复制代码'), locale),
              copiedLabel: localize(localized('Copied', '已复制'), locale),
              expandLabel: localize(localized('Expand code', '展开代码'), locale),
              collapseLabel: localize(localized('Collapse code', '折叠代码'), locale),
            },
            {
              variant: ({ code, language }: CodeBlockVariant) =>
                h(HighlightedSource, { code, language, highlightLine: state.highlightLine }),
              default: () =>
                h(HighlightedSource, {
                  code: codeVariants[0].code,
                  language: props.language ?? 'ts',
                  highlightLine: state.highlightLine,
                }),
            },
          ),
        ]),
        h(CodeBlockExample, { locale }),
      ]),
  }),
  CodeBlockExample,
);

export const callout = withPreload(
  (locale: Locale): VNode => h(CalloutExample, { locale }),
  CalloutExample,
);

const dividerVariants = [
  { value: 'solid', label: localized('Solid', '实线') },
  { value: 'dashed', label: localized('Dashed', '虚线') },
  { value: 'dotted', label: localized('Dotted', '点线') },
  { value: 'strong', label: localized('Strong', '加粗') },
  { value: 'double', label: localized('Double', '双线') },
  { value: 'fade', label: localized('Fade', '渐变淡出') },
  { value: 'dots', label: localized('Ornamental dots', '三点饰线') },
] as const;

export const divider = withPreload(
  defineSpecimen<Pick<DividerProps, 'orientation' | 'variant' | 'align'>>()({
    initialProps: { orientation: 'horizontal', variant: 'solid', align: 'center' },
    initialState: () => ({}),
    controls: {
      props: {
        orientation: {
          kind: 'select',
          label: localized('Orientation', '方向'),
          options: [
            { value: 'horizontal', label: localized('Horizontal', '水平') },
            { value: 'vertical', label: localized('Vertical', '垂直') },
          ],
        },
        variant: { kind: 'select', label: localized('Variant', '变体'), options: dividerVariants },
        align: {
          kind: 'select',
          label: localized('Label align', '标签对齐'),
          options: [
            { value: 'start', label: localized('Start', '起始') },
            { value: 'center', label: localized('Center', '居中') },
            { value: 'end', label: localized('End', '末尾') },
          ],
        },
      },
    },
    render: ({ locale, props }) =>
      h(DividerExample, { locale, configuration: props, variants: dividerVariants }),
  }),
  DividerExample,
);
