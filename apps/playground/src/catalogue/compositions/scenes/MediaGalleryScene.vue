<script setup lang="ts">
import {
  type CarouselItem,
  presence,
  staggerStyle,
  UiCarousel,
  UiGrid,
  UiGridItem,
  UiImagePreview,
  UiStack,
  UiTag,
} from '@neoverse-ui/vue';
import { computed, ref, shallowRef } from 'vue';
import { type Locale, localize, localized } from '../../../content/playground-content';
import { artwork } from '../artwork';
import { bindGalleryFilterMotion } from './gallery-filter-motion';

const props = defineProps<{ locale: Locale }>();
type Work = (typeof artwork)[number];
const tags = [
  { value: 'all', label: localized('All works', '全部作品') },
  { value: 'light', label: localized('Light', '光影') },
  { value: 'space', label: localized('Space', '空间') },
  { value: 'motion', label: localized('Motion', '动势') },
] as const;
const activeTag = ref<(typeof tags)[number]['value']>('all');
const activeSlide = ref(0);
const previewOpen = ref(false);
const preview = shallowRef<{ work: Work; origin: HTMLImageElement | null }>();
const filteredWorks = computed(() =>
  activeTag.value === 'all' ? artwork : artwork.filter((work) => work.tag === activeTag.value),
);
const carouselItems = computed<readonly CarouselItem[]>(() =>
  filteredWorks.value.map((work) => ({
    id: work.id,
    label: localize(work.title, props.locale),
    src: work.src,
    alt: localize(work.summary, props.locale),
  })),
);
const grid = ref<HTMLElement | null>(null);
const { stageEntry, pinExit } = bindGalleryFilterMotion(activeTag, grid);

function selectTag(tag: typeof activeTag.value) {
  if (activeTag.value === tag) return;
  activeTag.value = tag;
  activeSlide.value = 0;
}

function openPreview(work: Work, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  button.focus({ preventScroll: true });
  preview.value = {
    work,
    origin: button.querySelector('img'),
  };
  previewOpen.value = true;
}
</script>

<template>
  <UiStack :gap="4" class="ui-layout-query-scope px-2" data-composition-scene="media-gallery">
    <div class="flex flex-wrap items-center gap-2">
      <UiTag
        v-for="option in tags"
        :key="option.value"
        interactive
        :selected="activeTag === option.value"
        @click="selectTag(option.value)"
      >
        {{ localize(option.label, props.locale) }}
      </UiTag>
    </div>
    <UiGrid :columns="{ base: 1, lg: 3 }" responsive-to="container" :gap="5" align="start">
      <UiGridItem :col-span="{ base: 1, lg: 2 }" responsive-to="container">
        <UiCarousel
          v-model="activeSlide"
          :items="carouselItems"
          surface="none"
          loop
          v-bind="{ ariaLabel: props.locale === 'zh' ? '精选作品' : 'Featured artwork' }"
          :previous-label="props.locale === 'zh' ? '上一幅' : 'Previous work'"
          :next-label="props.locale === 'zh' ? '下一幅' : 'Next work'"
          :slide-label="props.locale === 'zh' ? '作品' : 'Work'"
        >
          <template #slide="{ item }">
            <img
              :src="item.src"
              :alt="item.alt"
              class="aspect-[8/5] w-full rounded-card object-cover"
            >
          </template>
        </UiCarousel>
      </UiGridItem>
      <div
        ref="grid"
        class="relative grid min-w-0 content-start gap-4"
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
            data-gallery-card
          >
            <button
              type="button"
              class="group flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-control text-left"
              aria-haspopup="dialog"
              @click="openPreview(work, $event)"
            >
              <img
                :src="work.src"
                alt=""
                class="aspect-[8/5] w-1/3 shrink-0 rounded-control object-cover"
                data-neoverse-content-reveal
              >
              <span class="grid gap-1" data-neoverse-content-reveal>
                <span class="text-label-lg font-label text-primary">{{
                  localize(work.title, props.locale)
                }}</span>
                <span class="text-body-sm text-secondary group-hover:underline">
                  {{ props.locale === 'zh' ? '全屏预览' : 'Full screen' }}
                </span>
              </span>
            </button>
          </div>
        </TransitionGroup>
      </div>
    </UiGrid>
    <UiImagePreview
      v-if="preview"
      v-model:open="previewOpen"
      :origin="preview.origin"
      :src="preview.work.src"
      :alt="localize(preview.work.title, props.locale)"
      :caption="localize(preview.work.summary, props.locale)"
      @close="!previewOpen && (preview = undefined)"
    />
  </UiStack>
</template>
