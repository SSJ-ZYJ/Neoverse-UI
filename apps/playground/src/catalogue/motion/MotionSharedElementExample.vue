<script setup lang="ts">
import { startViewTransition } from '@neoverse-ui/motion';
import { UiButton, UiSurface } from '@neoverse-ui/vue';
import { nextTick, ref } from 'vue';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';

const props = defineProps<LabModuleProps>();
const copy = {
  title: localized('Shared-element preview', '一镜到底（Shared-element preview）'),
  description: localized(
    'Open a work to expand its cover. Go back to see it travel to the same card.',
    '点开任意作品，封面从卡片展开；返回时缩回原来的卡片。',
  ),
  back: localized('Back to works', '返回作品列表'),
};
const works = [
  {
    id: 'orbit',
    title: localized('Orbit', '轨道'),
    caption: localized('An orbital study in cobalt and amber.', '钴蓝与琥珀色的轨道习作。'),
    cover: 'radial-gradient(circle at 64% 40%, #ffd58e 0 14%, #546ee8 15% 31%, #20264c 32%)',
  },
  {
    id: 'canopy',
    title: localized('Canopy', '林冠'),
    caption: localized('Layered foliage built from curved forms.', '以弧线叠出林冠的层次。'),
    cover:
      'repeating-radial-gradient(ellipse at 20% 110%, #d2ec9b 0 8%, #439d76 9% 15%, #1c554a 16% 23%)',
  },
  {
    id: 'dunes',
    title: localized('Dunes', '沙丘'),
    caption: localized('A terrain study in warm light.', '暖光下的地貌习作。'),
    cover: 'linear-gradient(154deg, #652d5c 0 28%, #ce6b70 29% 48%, #ffbe84 49% 68%, #8f446a 69%)',
  },
] as const;

type Work = (typeof works)[number];
const outlet = ref<HTMLElement | null>(null);
const selected = ref<Work | null>(null);
let updating = false;

async function showWork(work: Work, direction: 'forward' | 'backward'): Promise<void> {
  const target = outlet.value;
  if (!target || updating) return;
  updating = true;
  await startViewTransition(
    async () => {
      try {
        selected.value = direction === 'forward' ? work : null;
        await nextTick();
        const focusTarget =
          direction === 'forward' ? '[data-motion-work-back]' : `[data-motion-work="${work.id}"]`;
        target.querySelector<HTMLElement>(focusTarget)?.focus({ preventScroll: true });
      } finally {
        updating = false;
      }
    },
    { variant: 'morph', morphKey: work.id, direction, target, resizeTarget: null },
  );
}
</script>

<template>
  <UiSurface surface="none" class="playground-specimen-panel grid min-w-0 gap-3">
    <LabSpecimenHeader
      :title="localize(copy.title, props.locale)"
      :description="localize(copy.description, props.locale)"
    />
    <div ref="outlet" data-motion-work-gallery class="min-w-0">
      <article v-if="selected" class="grid max-w-reading gap-3">
        <UiButton
          data-motion-work-back
          size="sm"
          variant="secondary"
          class="justify-self-start"
          @click="showWork(selected, 'backward')"
        >
          {{ localize(copy.back, props.locale) }}
        </UiButton>
        <div
          :data-neoverse-page-morph="selected.id"
          class="aspect-video rounded-card"
          :style="{ backgroundImage: selected.cover }"
        />
        <h3 class="text-title-sm font-title">{{ localize(selected.title, props.locale) }}</h3>
        <p class="text-body-sm text-secondary">{{ localize(selected.caption, props.locale) }}</p>
      </article>
      <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <button
          v-for="work in works"
          :key="work.id"
          type="button"
          :data-motion-work="work.id"
          class="grid min-w-0 cursor-pointer gap-2 rounded-card text-start"
          @click="showWork(work, 'forward')"
        >
          <span
            :data-neoverse-page-morph="work.id"
            class="aspect-video rounded-card"
            :style="{ backgroundImage: work.cover }"
          />
          <span class="text-body-sm">{{ localize(work.title, props.locale) }}</span>
        </button>
      </div>
    </div>
  </UiSurface>
</template>
