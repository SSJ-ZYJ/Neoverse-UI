import { formatFileSize } from '@neoverse-ui/tokens';
import {
  type CarouselItem,
  type CarouselProps,
  type FileUploadItem,
  type FileUploadProps,
  type TreeNode,
  type TreeProps,
  UiBadge,
  UiCarousel,
  UiFileUpload,
  UiTree,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { type Locale, localize, localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { disabled, radius, validationOptions } from './shared';

const readonlyControl = { kind: 'boolean', label: localized('Read-only', '只读') } as const;

const treeSelectionOptions = [
  { value: 'single', label: localized('Single', '单选') },
  { value: 'multiple', label: localized('Multiple', '多选') },
  { value: 'none', label: localized('None', '不选中') },
] as const;

function buildTreeItems(locale: Locale): readonly TreeNode[] {
  return [
    {
      id: 'packages',
      label: 'packages',
      description: localize(localized('Published workspaces', '可发布工作区包'), locale),
      children: [
        { id: 'tokens', label: 'tokens', description: 'CSS variables & contracts' },
        { id: 'tailwind', label: 'tailwind', description: 'Material & component styles' },
        {
          id: 'adapters',
          label: 'adapters',
          children: [
            { id: 'vue', label: 'vue' },
            { id: 'react', label: 'react' },
          ],
        },
        { id: 'legacy', label: 'legacy', disabled: true },
      ],
    },
    {
      id: 'docs',
      label: 'docs',
      children: [
        { id: 'architecture', label: 'architecture/README.md' },
        { id: 'testing', label: 'testing/README.md' },
      ],
    },
  ];
}

function buildCarouselItems(locale: Locale): readonly CarouselItem[] {
  return [
    {
      id: 'glass',
      label: localize(localized('Aurora Glass', '极光玻璃'), locale),
      caption: localize(
        localized(
          'Adaptive translucent surfaces with shared directional edge highlights.',
          '具备方向性边缘高光的自适应半透明表面。',
        ),
        locale,
      ),
    },
    {
      id: 'frosted',
      label: localize(localized('Frosted', '磨砂'), locale),
      caption: localize(
        localized(
          'Native CSS backdrop blur with crisp neutral borders and zero JS runtime.',
          '原生 CSS 背景模糊与克制中性边框，无需 JavaScript 运行时。',
        ),
        locale,
      ),
    },
    {
      id: 'solid',
      label: localize(localized('Solid', '实体'), locale),
      caption: localize(
        localized(
          'High-legibility opaque semantic surfaces for dense workspaces.',
          '面向高密度工作区的高可读不透明语义表面。',
        ),
        locale,
      ),
    },
    {
      id: 'motion',
      label: localize(localized('Declarative Motion', '声明式动效'), locale),
      caption: localize(
        localized(
          'SSR-safe scroll reveal, stagger waves, and reduced-motion fallbacks.',
          'SSR 安全的滚动揭示、错峰队列与减少动效回退。',
        ),
        locale,
      ),
    },
  ];
}

function initialUploadItems(): FileUploadItem[] {
  return [
    {
      id: 'release-notes',
      name: 'release-0.6.0-notes.md',
      size: 18432,
      type: 'text/markdown',
      status: 'success',
      progress: 100,
    },
    {
      id: 'optical-preview',
      name: 'aurora-optical-baseline.png',
      size: 624120,
      type: 'image/png',
      status: 'uploading',
      progress: 64,
    },
  ];
}

/** Editable UiTree specimen */
export const tree = defineSpecimen<
  Pick<TreeProps, 'selectionMode' | 'showLines' | 'disabled'>,
  { expandedIds: string[]; selectedIds: string[] }
>()({
  initialProps: { selectionMode: 'single', showLines: true, disabled: false },
  initialState: () => ({ expandedIds: ['packages', 'adapters'], selectedIds: ['tokens'] }),
  controls: {
    props: {
      selectionMode: {
        kind: 'select',
        label: localized('Selection', '选择模式'),
        options: treeSelectionOptions,
      },
      showLines: { kind: 'boolean', label: localized('Guide lines', '层级引导线') },
      disabled,
    },
  },
  render: ({ props, state, setState, locale }) =>
    h('div', { class: 'mx-auto grid w-full max-w-container-sm gap-3', 'data-specimen-tree': '' }, [
      h(UiTree, {
        ...props,
        items: buildTreeItems(locale),
        expandedIds: state.expandedIds,
        selectedIds: state.selectedIds,
        ariaLabel: localize(localized('Workspace explorer tree', '工作区目录树'), locale),
        'onUpdate:expandedIds': (ids: string[]) => setState('expandedIds', ids),
        'onUpdate:selectedIds': (ids: string[]) => setState('selectedIds', ids),
      }),
      h(
        'p',
        { class: 'text-caption text-secondary', 'data-tree-readout': '' },
        `${localize(localized('Selected:', '已选：'), locale)} ${state.selectedIds.join(', ') || '—'}`,
      ),
    ]),
});

/** Editable UiCarousel specimen */
export const carousel = defineSpecimen<
  Pick<CarouselProps, 'loop' | 'showControls' | 'showIndicators' | 'slidesPerView' | 'radius'>,
  { index: number }
>()({
  initialProps: { loop: true, showControls: true, showIndicators: true, slidesPerView: 1 },
  initialState: () => ({ index: 0 }),
  controls: {
    props: {
      loop: { kind: 'boolean', label: localized('Loop', '循环播放') },
      showControls: { kind: 'boolean', label: localized('Nav buttons', '前后按钮') },
      showIndicators: { kind: 'boolean', label: localized('Indicators', '分页指示') },
      radius,
      slidesPerView: {
        kind: 'number',
        label: localized('Slides per view', '每屏可见数'),
        min: 1,
        max: 3,
      },
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      'div',
      { class: 'mx-auto grid w-full max-w-container-md gap-3', 'data-specimen-carousel': '' },
      [
        h(
          UiCarousel,
          {
            ...props,
            slidesPerView: Number(props.slidesPerView ?? 1),
            items: buildCarouselItems(locale),
            modelValue: state.index,
            ariaLabel: localize(localized('Material highlights', '材质亮点轮播'), locale),
            previousLabel: localize(localized('Previous slide', '上一项'), locale),
            nextLabel: localize(localized('Next slide', '下一项'), locale),
            slideLabel: localize(localized('Slide', '幻灯片'), locale),
            'onUpdate:modelValue': (index: number) => setState('index', index),
          },
          {
            slide: ({ item, index }: { item: CarouselItem; index: number }) =>
              h(
                'div',
                {
                  class: 'grid min-h-48 content-between gap-4 bg-surface-raised p-6 text-primary',
                },
                [
                  h('div', { class: 'flex items-center justify-between gap-2' }, [
                    h(UiBadge, { variant: 'info', size: 'sm' }, () => `0${index + 1}`),
                    h('span', { class: 'text-caption text-muted' }, item.id),
                  ]),
                  h('div', { class: 'grid gap-1' }, [
                    h('h4', { class: 'text-subtitle font-heading' }, item.label ?? ''),
                    h('p', { class: 'text-body-sm text-secondary' }, item.caption ?? ''),
                  ]),
                ],
              ),
          },
        ),
        h(
          'p',
          { class: 'text-caption text-secondary', 'data-carousel-readout': '' },
          `${localize(localized('Active slide:', '当前项：'), locale)} ${state.index + 1}`,
        ),
      ],
    ),
});

const uploadMaxSize = 2 * 1024 * 1024;

function uploadFormatter(locale: Locale): NonNullable<FileUploadProps['formatRejection']> {
  return ({ reason, file, message }, { maxFiles }) => {
    if (reason === 'count') {
      return localize(
        localized(`File limit: ${maxFiles}`, `最多选择 ${maxFiles} 个文件。`),
        locale,
      );
    }
    if (locale === 'en') return message;
    return reason === 'size'
      ? `${file.name} 超过大小上限 ${formatFileSize(uploadMaxSize)}。`
      : `${file.name} 的文件类型不受支持。`;
  };
}

/** Editable UiFileUpload specimen */
export const fileUpload = defineSpecimen<
  Pick<FileUploadProps, 'multiple' | 'validation' | 'disabled' | 'readonly' | 'radius'>,
  { items: FileUploadItem[] }
>()({
  initialProps: { multiple: true, validation: 'none', disabled: false, readonly: false },
  initialState: () => ({ items: initialUploadItems() }),
  controls: {
    props: {
      multiple: { kind: 'boolean', label: localized('Multiple files', '允许多选') },
      radius,
      validation: {
        kind: 'select',
        label: localized('Validation', '校验状态'),
        options: validationOptions,
      },
      disabled,
      readonly: readonlyControl,
    },
  },
  render: ({ props, state, setState, locale }) =>
    h(
      'div',
      { class: 'mx-auto grid w-full max-w-container-sm gap-3', 'data-specimen-file-upload': '' },
      [
        h(UiFileUpload, {
          ...props,
          modelValue: state.items,
          accept: 'image/*,.md,.json,.pdf',
          maxSize: uploadMaxSize,
          maxFiles: props.multiple ? 4 : 1,
          rejectBatchOnOverflow: !props.multiple,
          formatRejection: uploadFormatter(locale),
          label: localize(
            localized('Drop assets here or browse', '拖拽文件到此处或点击选择'),
            locale,
          ),
          description: localize(
            props.multiple
              ? localized(
                  'Accepts images, Markdown, JSON, or PDF up to 2 MB (max 4 files).',
                  '支持图片、Markdown、JSON 或 PDF，单文件不超过 2 MB（最多 4 个）。',
                )
              : localized(
                  'Replace the selection with one image, Markdown, JSON, or PDF up to 2 MB.',
                  '选择一个不超过 2 MB 的图片、Markdown、JSON 或 PDF 文件替换当前选择。',
                ),
            locale,
          ),
          buttonLabel: localize(localized('Choose files', '选择文件'), locale),
          removeLabel: localize(localized('Remove', '移除'), locale),
          retryLabel: localize(localized('Retry', '重试'), locale),
          'onUpdate:modelValue': (items: FileUploadItem[]) => setState('items', items),
          onRetry: (id: string) =>
            setState(
              'items',
              state.items.map((item) => {
                if (item.id !== id) return item;
                const { error: _error, ...rest } = item;
                return { ...rest, status: 'uploading', progress: 50 };
              }),
            ),
        }),
      ],
    ),
});
