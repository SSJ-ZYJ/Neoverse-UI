<script setup lang="ts">
import {
  type PageTransitionDirection,
  type PageTransitionVariant,
  startViewTransition,
  supportsParticleCapture,
  supportsParticleDissolve,
} from '@neoverse-ui/motion';
import { UiButton, UiCard, UiSegmentedControl, UiSurface } from '@neoverse-ui/vue';
import { type Component, computed, ref, watch } from 'vue';
import { frameView } from '../../app/frame-state';
import { localize, localized, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import type { MotionPageSpecimenProps } from '../../features/specimens/motion';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import { vRails } from '../../runtime/scrollbars';
import MotionPagePresets from './MotionPagePresets.vue';
import MotionSharedElementExample from './MotionSharedElementExample.vue';
import { motionPageCopy } from './motion-page-copy';
import { MotionPreviewFrame } from './motion-preview-frame';

type PipelinePreference = 'auto' | 'capture' | 'synthetic' | 'crossfade';
type StandardVariant = Exclude<PageTransitionVariant, 'dissolve'>;
type PageCategory = MotionPageSpecimenProps['category'];

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      frame?: Component;
      category?: PageCategory;
      variant?: StandardVariant;
      direction?: PageTransitionDirection;
      transitionScope?: 'region' | 'document';
      background?: 'shared' | 'surface';
      pipeline?: PipelinePreference;
      inlineControls?: boolean;
    }
  >(),
  {
    category: 'all',
    variant: 'glide',
    direction: 'forward',
    transitionScope: 'region',
    background: 'shared',
    pipeline: 'auto',
    inlineControls: true,
  },
);
const pageCopy = moduleCopy.motion.page;
const dissolveCopy = motionPageCopy.dissolve;
const activeCategory = ref<PageCategory>(props.category);
watch(
  () => props.category,
  (next) => {
    activeCategory.value = next;
  },
);
const categoryOptions = computed(() => [
  { value: 'all', label: localize(localized('All', '全部'), props.locale) },
  { value: 'standard', label: localize(localized('Presets', '预设'), props.locale) },
  { value: 'shared', label: localize(localized('Shared elements', '共享元素'), props.locale) },
  {
    value: 'dissolve',
    label: localize(localized('Particle dissolve', '粒子消散'), props.locale),
  },
]);
function setCategory(value: string): void {
  if (value === 'all' || value === 'standard' || value === 'shared' || value === 'dissolve') {
    activeCategory.value = value;
  }
}

const webglAvailable = supportsParticleDissolve();
const captureAvailable = supportsParticleCapture();
const pipelineOptions = computed(() => [
  { value: 'auto', label: localize(pageCopy.pipelineLabel.auto, props.locale) },
  { value: 'capture', label: localize(pageCopy.pipelineLabel.capture, props.locale) },
  { value: 'synthetic', label: localize(pageCopy.pipelineLabel.synthetic, props.locale) },
  { value: 'crossfade', label: localize(pageCopy.pipelineLabel.crossfade, props.locale) },
]);
const pipelinePreference = ref<PipelinePreference>(props.pipeline);
watch(
  () => props.pipeline,
  (next) => {
    if (next !== pipelinePreference.value) {
      pipelinePreference.value = next;
    }
  },
);
const resolvedPipelineLabel = computed(() => {
  const preference = pipelinePreference.value;
  if (!webglAvailable || preference === 'crossfade') {
    return localize(pageCopy.pipelineCrossfadeFallback, props.locale);
  }
  if (preference === 'synthetic') return localize(pageCopy.pipelineWebglSynthetic, props.locale);
  if (preference === 'capture') {
    return captureAvailable
      ? localize(pageCopy.pipelineWebgl, props.locale)
      : localize(pageCopy.pipelineCrossfadeFallback, props.locale);
  }
  return captureAvailable
    ? localize(pageCopy.pipelineWebgl, props.locale)
    : localize(pageCopy.pipelineWebglSynthetic, props.locale);
});

function setPipeline(value: string): void {
  if (value === 'auto' || value === 'capture' || value === 'synthetic' || value === 'crossfade') {
    pipelinePreference.value = value;
  }
}

const dissolveDemo = ref<'alpha' | 'beta'>('alpha');
const dissolveStage = ref<HTMLElement | null>(null);
const dissolveBusy = ref(false);

async function replayDissolve(): Promise<void> {
  if (dissolveBusy.value) return;
  dissolveBusy.value = true;
  try {
    await startViewTransition(
      () => {
        dissolveDemo.value = dissolveDemo.value === 'alpha' ? 'beta' : 'alpha';
      },
      {
        variant: 'dissolve',
        dissolveSource: dissolveStage.value,
        particle: pipelinePreference.value === 'auto' ? true : pipelinePreference.value,
      },
    );
  } finally {
    dissolveBusy.value = false;
  }
}
</script>

<template>
  <component :is="props.frame ?? MotionPreviewFrame">
    <div class="grid min-w-0 grid-cols-1 gap-5">
      <div v-if="props.inlineControls && !frameView" class="min-w-0 px-3">
        <div v-rails:horizontal class="playground-scroll-strip">
          <UiSegmentedControl
            data-motion-page-category
            size="sm"
            surface="auto"
            :aria-label="localize(localized('Transition category', '页面切换分类'), props.locale)"
            :model-value="activeCategory"
            :options="categoryOptions"
            @update:model-value="setCategory"
          />
        </div>
      </div>

      <MotionPagePresets
        v-if="activeCategory === 'all' || activeCategory === 'standard'"
        :locale="props.locale"
        :variant="props.variant"
        :direction="props.direction"
        :transition-scope="props.transitionScope"
        :background="props.background"
        :inline-controls="props.inlineControls"
      />

      <MotionSharedElementExample
        v-if="activeCategory === 'all' || activeCategory === 'shared'"
        :locale="props.locale"
      />

      <UiSurface
        v-if="activeCategory === 'all' || activeCategory === 'dissolve'"
        surface="none"
        class="playground-specimen-panel grid min-w-0 gap-3"
      >
        <div class="grid min-w-0 gap-3">
          <div class="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <LabSpecimenHeader
              class="flex-[1_1_18rem]"
              :title="localize(dissolveCopy.label, props.locale)"
              :description="localize(dissolveCopy.description, props.locale)"
            />
            <UiButton
              data-motion-page-dissolve
              size="sm"
              variant="secondary"
              :disabled="dissolveBusy"
              @click="replayDissolve"
            >
              {{ localize(pageCopy.replay, props.locale) }}
            </UiButton>
          </div>

          <div class="flex min-w-0 flex-wrap items-center gap-3">
            <div
              v-if="props.inlineControls"
              v-rails:horizontal
              class="playground-scroll-strip min-w-0"
            >
              <UiSegmentedControl
                :aria-label="localize(pageCopy.pipeline, props.locale)"
                :options="pipelineOptions"
                :model-value="pipelinePreference"
                size="sm"
                surface="auto"
                @update:model-value="setPipeline"
              />
            </div>
            <p class="min-w-0 text-caption text-secondary" role="status">
              {{ localize(pageCopy.pipeline, props.locale) }}: {{ resolvedPipelineLabel }}
            </p>
          </div>
        </div>

        <div ref="dissolveStage" class="playground-motion-stage">
          <UiCard
            v-if="dissolveDemo === 'alpha'"
            data-neoverse-dissolve=""
            class="grid w-full max-w-reading gap-1 p-5 text-center"
          >
            <p class="text-title-sm font-title text-primary">
              {{ localize(pageCopy.panelAlpha, props.locale) }}
            </p>
            <p class="text-body-sm text-secondary">
              startViewTransition(update, { dissolveSource })
            </p>
          </UiCard>
          <UiCard
            v-else
            data-neoverse-dissolve=""
            class="grid w-full max-w-reading gap-1 p-5 text-center"
          >
            <p class="text-title-sm font-title text-accent-primary">
              {{ localize(pageCopy.panelBeta, props.locale) }}
            </p>
            <p class="text-body-sm text-secondary">startViewTransition(update, { particle })</p>
          </UiCard>
        </div>
      </UiSurface>
    </div>
  </component>
</template>
