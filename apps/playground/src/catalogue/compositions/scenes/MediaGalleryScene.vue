<script setup lang="ts">
import {
  type CarouselItem,
  presence,
  staggerStyle,
  UiBadge,
  UiButton,
  UiCard,
  UiCarousel,
  UiImagePreview,
  UiReveal,
  UiStack,
  UiTag,
} from '@neoverse-ui/vue';
import { computed, ref, shallowRef } from 'vue';
import type { Locale } from '../../../content/playground-content';
import { bindGalleryFilterMotion } from './gallery-filter-motion';

const props = defineProps<{ locale: Locale }>();

interface ShowcaseWork {
  id: string;
  title: string;
  tag: 'materials' | 'layout' | 'motion';
  summary: string;
  src: string;
}

const ARTWORK_WIDTH = 800;
const LABEL_X = 56;
const LABEL_Y = 310;
const LABEL_HEIGHT = 72;
const LABEL_PADDING = 22;
const LABEL_MIN_WIDTH = 320;
const LABEL_MAX_WIDTH = ARTWORK_WIDTH - LABEL_X * 2;
const LABEL_FONT_SIZE = 28;
// Conservative average advance for the system-ui stack; keeps the generated
// caption inside its plate without measuring fonts at build time.
const LABEL_ADVANCE_RATIO = 0.58;

function makeArtwork(title: string, accent: string, shade: string): string {
  const estimatedTextWidth = title.length * LABEL_FONT_SIZE * LABEL_ADVANCE_RATIO;
  const labelWidth = Math.min(
    LABEL_MAX_WIDTH,
    Math.max(LABEL_MIN_WIDTH, Math.ceil(estimatedTextWidth) + LABEL_PADDING * 2),
  );
  const labelFontSize = Math.min(
    LABEL_FONT_SIZE,
    Math.floor(((labelWidth - LABEL_PADDING * 2) / estimatedTextWidth) * LABEL_FONT_SIZE),
  );
  const labelBaseline = LABEL_Y + LABEL_HEIGHT / 2 + labelFontSize * 0.35;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ARTWORK_WIDTH} 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${accent}"/><stop offset="100%" stop-color="${shade}"/></linearGradient></defs><rect width="${ARTWORK_WIDTH}" height="450" fill="url(#g)"/><circle cx="640" cy="110" r="140" fill="white" fill-opacity="0.16"/><rect x="${LABEL_X}" y="${LABEL_Y}" width="${labelWidth}" height="${LABEL_HEIGHT}" rx="18" fill="white" fill-opacity="0.18"/><text x="${LABEL_X + LABEL_PADDING}" y="${labelBaseline.toFixed(1)}" fill="white" font-family="system-ui,sans-serif" font-size="${labelFontSize}" font-weight="600">${title}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const works: readonly ShowcaseWork[] = [
  {
    id: 'aurora-study',
    title: 'Aurora Material Study',
    tag: 'materials',
    summary: 'Layered translucent elevation across light and dark scenes.',
    src: makeArtwork('Aurora Material Study', '#3b82f6', '#1e293b'),
  },
  {
    id: 'split-workspace',
    title: 'Split-Pane Studio',
    tag: 'layout',
    summary: 'Container-responsive grid and keyboard split regions.',
    src: makeArtwork('Split-Pane Studio', '#0f766e', '#0f172a'),
  },
  {
    id: 'stagger-wave',
    title: 'Declarative Motion Wave',
    tag: 'motion',
    summary: 'SSR-safe scroll reveal and staggered card cadence.',
    src: makeArtwork('Declarative Motion Wave', '#6366f1', '#1e1b4b'),
  },
  {
    id: 'frosted-panel',
    title: 'Frosted Editorial Sheet',
    tag: 'materials',
    summary: 'Native backdrop blur with neutral borders and fallbacks.',
    src: makeArtwork('Frosted Editorial Sheet', '#475569', '#0f172a'),
  },
];

const activeTag = ref<'all' | 'materials' | 'layout' | 'motion'>('all');
const activeSlide = ref(0);
const previewOpen = ref(false);
const preview = shallowRef<{ work: ShowcaseWork; origin: HTMLImageElement | null }>();

function openPreview(work: ShowcaseWork, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  button.focus({ preventScroll: true });
  preview.value = {
    work,
    origin: button.closest('[data-gallery-card]')?.querySelector('img') ?? null,
  };
  previewOpen.value = true;
}

function releasePreview() {
  if (!previewOpen.value) preview.value = undefined;
}

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        carouselLabel: '精选作品轮播',
        preview: '全屏预览',
        tags: [
          { value: 'all', label: '全部作品' },
          { value: 'materials', label: '材质' },
          { value: 'layout', label: '布局' },
          { value: 'motion', label: '动效' },
        ] as const,
      }
    : {
        carouselLabel: 'Featured showcase carousel',
        preview: 'Inspect preview',
        tags: [
          { value: 'all', label: 'All works' },
          { value: 'materials', label: 'Materials' },
          { value: 'layout', label: 'Layout' },
          { value: 'motion', label: 'Motion' },
        ] as const,
      },
);

const carouselItems = computed<readonly CarouselItem[]>(() =>
  works.map((work) => ({
    id: work.id,
    label: work.title,
    caption: work.summary,
    src: work.src,
    alt: work.title,
  })),
);

const filteredWorks = computed(() =>
  activeTag.value === 'all' ? works : works.filter((work) => work.tag === activeTag.value),
);

const grid = ref<HTMLElement | null>(null);
const { stageEntry, pinExit } = bindGalleryFilterMotion(activeTag, grid);
</script>

<template>
  <UiStack :gap="5" data-composition-scene="media-gallery">
    <UiReveal variant="rise" once>
      <UiCarousel v-model="activeSlide" :items="carouselItems" loop :ariaLabel="copy.carouselLabel">
        <template #slide="{ item }">
          <div class="ui-aspect-ratio rounded-card" data-nv-aspect="21/9">
            <img :src="item.src" :alt="item.alt ?? ''" class="ui-carousel__image">
          </div>
        </template>
      </UiCarousel>
    </UiReveal>

    <div class="flex flex-wrap items-center gap-2">
      <UiTag
        v-for="option in copy.tags"
        :key="option.value"
        interactive
        :selected="activeTag === option.value"
        @click="activeTag = option.value"
      >
        {{ option.label }}
      </UiTag>
    </div>

    <div
      ref="grid"
      class="relative grid grid-cols-1 content-start gap-4 md:grid-cols-2"
      data-gallery-grid
      data-neoverse-size-motion
    >
      <TransitionGroup
        appear
        name="nv"
        move-class="transition-none"
        @before-enter="stageEntry"
        @before-leave="pinExit"
      >
        <div
          v-for="(work, index) in filteredWorks"
          :key="work.id"
          v-bind="presence('fade', undefined, { contentReveal: true })"
          class="relative min-w-0"
          :style="staggerStyle(index)"
        >
          <UiCard class="h-full" data-gallery-card>
            <UiStack :gap="3" class="h-full">
              <div
                class="ui-aspect-ratio overflow-hidden rounded-control"
                data-nv-aspect="16/9"
                data-neoverse-content-reveal
              >
                <img
                  :src="work.src"
                  :alt="work.title"
                  class="h-full w-full rounded-control object-cover"
                >
              </div>
              <div class="flex items-start justify-between gap-2">
                <h4 class="text-subtitle font-heading text-primary" data-neoverse-content-reveal>
                  {{ work.title }}
                </h4>
                <UiBadge variant="neutral" size="sm" class="shrink-0">{{ work.tag }}</UiBadge>
              </div>
              <p class="text-body-sm text-secondary" data-neoverse-content-reveal>
                {{ work.summary }}
              </p>
              <div class="mt-auto flex justify-end pt-1">
                <UiButton variant="secondary" size="sm" @click="openPreview(work, $event)">
                  {{ copy.preview }}
                </UiButton>
              </div>
            </UiStack>
          </UiCard>
        </div>
      </TransitionGroup>
    </div>

    <UiImagePreview
      v-if="preview"
      v-model:open="previewOpen"
      :origin="preview.origin"
      :src="preview.work.src"
      :alt="preview.work.title"
      :caption="preview.work.summary"
      @close="releasePreview"
    />
  </UiStack>
</template>
