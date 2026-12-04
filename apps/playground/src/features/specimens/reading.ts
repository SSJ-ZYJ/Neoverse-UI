import {
  type HoverCardProps,
  type ImagePreviewProps,
  type ProseProps,
  type TableOfContentsProps,
  UiButton,
  UiHoverCard,
  UiImagePreview,
  UiProse,
  UiTableOfContents,
} from '@neoverse-ui/vue';
import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';
import sampleImage from '../../assets/image-preview-sample.svg';
import { localize, localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { disabled } from './shared';

const measureOptions = [
  { value: 'reading', label: localized('Reading', '阅读') },
  { value: 'wide', label: localized('Wide', '宽') },
  { value: 'none', label: localized('None', '无') },
] as const;

/** The editable Prose specimen */
export const prose = defineSpecimen<Pick<ProseProps, 'measure'>>()({
  initialProps: { measure: 'reading' },
  initialState: () => ({}),
  controls: {
    props: {
      measure: { kind: 'select', label: localized('Measure', '行宽'), options: measureOptions },
    },
  },
  render: ({ props }) =>
    h(
      'div',
      { class: 'mx-auto w-full max-w-container-lg' },
      h(UiProse, { as: 'article', class: 'mx-auto', measure: props.measure ?? 'reading' }, () => [
        h('h2', {}, 'Designing with shared contracts'),
        h(
          'p',
          {},
          'A component library stays coherent when typography, spacing, optics and motion come from the same vocabulary. Prose is where that vocabulary is most visible.',
        ),
        h(
          'blockquote',
          {},
          h('p', {}, 'Reading rhythm is a system property, not a per-page adjustment.'),
        ),
        h('h3', {}, 'One scale, two frameworks'),
        h('ul', {}, [
          h('li', {}, 'Tokens own the values.'),
          h('li', {}, 'Tailwind owns the selectors.'),
          h('li', {}, 'Adapters own behavior and accessibility.'),
        ]),
        h(
          'p',
          {},
          'The reading measure constrains line length without constraining the surface behind it.',
        ),
      ]),
    ),
});

const tableOfContentsAppearances = [
  { value: 'rail', label: localized('Minimal outline', '简约目录') },
  { value: 'bulleted', label: localized('Bulleted outline', '圆点目录') },
  { value: 'numbered', label: localized('Numbered index', '编号目录') },
] as const;
const tableOfContentsSections = [
  { id: 'spec-toc-overview', title: localized('Overview', '概览'), level: 1 },
  {
    id: 'spec-toc-contracts',
    title: localized('Contracts and conventions', '契约与约定'),
    level: 1,
  },
  { id: 'spec-toc-tokens', title: localized('Tokens', '令牌'), level: 2 },
  { id: 'spec-toc-token-names', title: localized('Naming', '命名'), level: 3 },
  { id: 'spec-toc-adapters', title: localized('Adapters', '适配器'), level: 2 },
  { id: 'spec-toc-validation', title: localized('Validation', '验证'), level: 1 },
] as const;
const tableOfContentsItems = {
  en: tableOfContentsSections.map(({ id, title, level }) => ({ id, label: title.en, level })),
  zh: tableOfContentsSections.map(({ id, title, level }) => ({ id, label: title.zh, level })),
};

const TableOfContentsReadingPane = defineComponent({
  emits: ['positionChange'],
  setup(_, { emit, slots }) {
    const pane = ref<HTMLElement | null>(null);
    function reportPosition() {
      if (pane.value) emit('positionChange', pane.value.getBoundingClientRect().top);
    }

    onMounted(() => {
      // The component's offset uses viewport coordinates, even when only the outer page scrolls.
      window.addEventListener('scroll', reportPosition, { capture: true, passive: true });
      window.addEventListener('resize', reportPosition, { passive: true });
      reportPosition();
    });
    onBeforeUnmount(() => {
      window.removeEventListener('scroll', reportPosition, { capture: true });
      window.removeEventListener('resize', reportPosition);
    });

    return () =>
      h(
        'div',
        {
          ref: pane,
          class:
            'nv-scroll-smooth grid max-h-96 gap-12 overflow-auto rounded-panel border border-subtle bg-surface-subtle p-6',
          'data-specimen-reading-pane': '',
        },
        slots.default?.(),
      );
  },
});

/** The editable TableOfContents specimen */
export const tableOfContents = defineSpecimen<
  Pick<TableOfContentsProps, 'offset' | 'maxLevel'> & {
    appearance: NonNullable<TableOfContentsProps['appearance']> | 'all';
  },
  { active: string; paneTop: number }
>()({
  initialProps: { appearance: 'rail', offset: 96, maxLevel: 3 },
  initialState: () => ({ active: 'spec-toc-overview', paneTop: 0 }),
  controls: {
    props: {
      appearance: {
        kind: 'select',
        label: localized('Appearance', '外观'),
        options: [
          ...tableOfContentsAppearances,
          { value: 'all', label: localized('Compare all three', '并排对照三种目录') },
        ],
      },
      offset: { kind: 'number', label: localized('Scroll offset', '滚动偏移'), min: 0, max: 240 },
      maxLevel: { kind: 'number', label: localized('Max level', '最大层级'), min: 1, max: 4 },
    },
  },
  render: ({ props, state, setState, locale }) => {
    const appearance = props.appearance ?? 'rail';
    const compare = appearance === 'all';
    const previews = compare
      ? tableOfContentsAppearances
      : tableOfContentsAppearances.filter(({ value }) => value === appearance);
    const items = tableOfContentsItems[locale];
    return h(
      'div',
      {
        class: [
          'mx-auto grid w-full max-w-container-lg gap-6',
          !compare && 'md:grid-cols-[14rem_minmax(0,1fr)]',
        ],
      },
      [
        h(
          'div',
          { class: compare ? 'grid gap-5 sm:grid-cols-3' : 'self-start' },
          previews.map(({ value, label }) => {
            const name = localize(label, locale);
            return h('div', { class: 'min-w-0', key: compare ? value : 'preview' }, [
              compare ? h('h3', { class: 'mb-2 text-label-sm text-secondary' }, name) : null,
              h(UiTableOfContents, {
                appearance: value,
                items,
                ariaLabel: compare ? name : localize(localized('On this page', '本页目录'), locale),
                activeId: state.active,
                offset: state.paneTop + (props.offset ?? 96),
                maxLevel: props.maxLevel ?? 3,
                'data-specimen-contents': value,
                'onUpdate:activeId': (id: string) => setState('active', id),
              }),
            ]);
          }),
        ),
        h(
          TableOfContentsReadingPane,
          { onPositionChange: (top: number) => setState('paneTop', top) },
          () =>
            items.map(({ id, label }, index) =>
              h(
                'section',
                {
                  id,
                  class:
                    index === items.length - 1 ? 'min-h-96 scroll-mt-6' : 'min-h-40 scroll-mt-6',
                },
                [
                  h('h3', { class: 'm-0 text-title-sm font-title text-primary' }, label),
                  h(
                    'p',
                    { class: 'mt-2 text-body-sm text-secondary' },
                    localize(
                      localized(
                        'Scroll this panel to watch the current section follow the reading position.',
                        '滚动此面板，观察当前章节随阅读位置更新。',
                      ),
                      locale,
                    ),
                  ),
                ],
              ),
            ),
        ),
      ],
    );
  },
});

/** The editable HoverCard specimen */
export const hoverCard = defineSpecimen<
  Pick<HoverCardProps, 'openDelay' | 'closeDelay' | 'disabled' | 'placement'>
>()({
  initialProps: { openDelay: 300, closeDelay: 160, disabled: false, placement: 'bottom' },
  initialState: () => ({}),
  controls: {
    props: {
      openDelay: { kind: 'number', label: localized('Open delay', '打开延迟'), min: 0, max: 1000 },
      closeDelay: {
        kind: 'number',
        label: localized('Close delay', '关闭延迟'),
        min: 0,
        max: 1000,
      },
      disabled,
    },
  },
  render: ({ props, locale }) =>
    h('div', { class: 'mx-auto grid w-full max-w-container-sm justify-items-center' }, [
      h(
        UiHoverCard,
        {
          ...props,
          ariaLabel: localize(localized('Contributor profile', '贡献者资料'), locale),
        },
        {
          trigger: () =>
            h(
              'span',
              { class: 'text-body-sm font-medium text-primary underline decoration-dotted' },
              '@ada',
            ),
          default: () =>
            h('div', { class: 'grid gap-2' }, [
              h('strong', { class: 'text-body font-medium text-primary' }, 'Ada Lovelace'),
              h(
                'span',
                { class: 'text-caption text-secondary' },
                localize(localized('Systems and notation', '系统与记号'), locale),
              ),
              h(
                'p',
                { class: 'm-0 text-body-sm text-secondary' },
                localize(
                  localized(
                    'Hover cards expose context without stealing focus or blocking the page.',
                    '悬浮卡提供上下文，不抢占焦点，也不阻塞页面。',
                  ),
                  locale,
                ),
              ),
            ]),
        },
      ),
    ]),
});

/** The editable ImagePreview specimen */
export const imagePreview = defineSpecimen<
  Pick<ImagePreviewProps, 'caption' | 'minScale' | 'maxScale'>,
  { open: boolean }
>()({
  initialProps: {
    caption: 'Aurora over a calm mountain lake',
    minScale: 0.5,
    maxScale: 4,
  },
  initialState: () => ({ open: false }),
  controls: {
    props: {
      caption: { kind: 'text', label: localized('Caption', '说明') },
      minScale: {
        kind: 'number',
        label: localized('Min scale', '最小缩放'),
        min: 0.25,
        max: 1,
        step: 0.05,
        precision: 2,
      },
      maxScale: {
        kind: 'number',
        label: localized('Max scale', '最大缩放'),
        min: 2,
        max: 8,
        step: 0.25,
        precision: 2,
      },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto grid w-full max-w-container-sm justify-items-center gap-4' }, [
      h(
        UiButton,
        {
          type: 'button',
          variant: 'secondary',
          'data-contract-image-preview-trigger': '',
          onClick: () => setState('open', true),
        },
        () => localize(localized('Open image preview', '打开图片预览'), locale),
      ),
      h(UiImagePreview, {
        src: sampleImage,
        alt: localize(localized('Aurora over a calm mountain lake', '极光下的静谧山湖'), locale),
        ...(props.caption ? { caption: props.caption } : {}),
        minScale: Number(props.minScale ?? 0.5),
        maxScale: Number(props.maxScale ?? 4),
        open: state.open,
        closeLabel: localize(localized('Close preview', '关闭预览'), locale),
        zoomInLabel: localize(localized('Zoom in', '放大'), locale),
        zoomOutLabel: localize(localized('Zoom out', '缩小'), locale),
        resetLabel: localize(localized('Reset zoom', '重置缩放'), locale),
        'onUpdate:open': (value: boolean) => setState('open', value),
      }),
    ]),
});
