<script setup lang="ts">
import { surfaceOcclusionProps } from '@neoverse-ui/glass-runtime';
import { UiButton, UiIconButton, UiSegmentedControl, UiSlider } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { vPageEntry } from '../../app/page-change';
import {
  appCopy,
  catalogueSecondary,
  formatLocalized,
  type Locale,
  localize,
  localized,
} from '../../content/playground-content';
import type { LabFamilyEntry, LabSpecimen, SpecimenId } from '../catalogue/lab-modules';
import type { SpecimenSession } from '../specimens/lab-specimen-config';
import LabIcon from '../workspace/LabIcon.vue';
import LabOverviewHero from '../workspace/LabOverviewHero.vue';
import type { SampleSurface } from '../workspace/showcase-surface';
import LabPreviewReveal from './LabPreviewReveal.vue';
import { type StageBackground, stageBackgrounds } from './stage-background';
import {
  createStageTransform,
  maxStageZoom,
  minStageZoom,
  stageZoomStepRatio,
  stageZoomTrackSteps,
} from './useStageTransform';

const props = defineProps<{
  locale: Locale;
  family: LabFamilyEntry | undefined;
  specimen: LabSpecimen | undefined;
  session: SpecimenSession | undefined;
  previewPending: boolean;
  previewFailed?: boolean;
  background: StageBackground;
  surface: SampleSurface;
  exampleTitle?: string | undefined;
}>();
const emit = defineEmits<{
  navigate: [specimen: SpecimenId];
  background: [value: string];
}>();

const FocusedSpecimen = () => {
  const preview = props.specimen?.preview;
  return typeof preview === 'function'
    ? preview(props.locale)
    : props.session?.render(props.locale);
};

const copy = {
  move: localized('Move preview', '移动预览'),
  moveHint: localized(
    'Drag, or use the arrow keys. Press Home to recenter.',
    '拖拽或使用方向键移动，按 Home 复位。',
  ),
  zoomRange: localized('Preview zoom', '预览缩放'),
  zoomOut: localized('Zoom out preview', '缩小预览'),
  zoomIn: localized('Zoom in preview', '放大预览'),
  zoomReset: localized('Reset preview zoom', '恢复原始大小'),
  zoomStatus: localized('Preview zoom: {zoom}%', '预览缩放：{zoom}%'),
} as const;

const specimenSecondary = computed(() =>
  props.specimen === undefined ? undefined : catalogueSecondary(props.specimen.label, props.locale),
);

const {
  dragging,
  zoom,
  zoomTrack,
  contentStyle,
  startDrag,
  startStageDrag,
  dragMove,
  endDrag,
  nudge,
  resetPosition,
  adjustZoom,
  queueZoom,
  updateZoom,
  zoomWithWheel,
  resetZoom,
} = createStageTransform(() => props.specimen?.id);
const zoomAria = computed(() => ({ ariaValueText: `${Math.round(zoom.value)}%` }));

const backgroundOptions = computed(() =>
  stageBackgrounds.map((value) => ({
    value,
    label: localize(appCopy.stageBackground.options[value], props.locale),
  })),
);
</script>

<template>
  <div
    data-playground-page
    class="playground-stage"
    :class="{
      'playground-stage--focused': specimen,
      'playground-stage--composition': specimen?.kind === 'composition',
    }"
  >
    <div
      class="playground-stage__chrome"
      data-neoverse-layout-handoff="stage-chrome"
      v-bind="surfaceOcclusionProps"
    >
      <div class="playground-stage__identity">
        <p v-if="specimen" class="playground-stage__label text-label-sm font-label text-secondary">
          <span aria-hidden="true" />
          {{ localize(appCopy.previewStage, locale) }}
        </p>
        <p v-else class="playground-stage__label text-label-sm font-label text-secondary">
          <span aria-hidden="true" />
          {{ localize(appCopy.navigation.overview, locale) }}
        </p>
        <button
          v-if="specimen"
          type="button"
          class="playground-stage__grip"
          data-stage-move-handle
          :aria-label="localize(copy.move, locale)"
          :title="localize(copy.moveHint, locale)"
          :data-dragging="dragging || undefined"
          @pointerdown="startDrag"
          @pointermove="dragMove"
          @pointerup="endDrag"
          @pointercancel="endDrag"
          @lostpointercapture="endDrag"
          @keydown="nudge"
          @dblclick="resetPosition"
        >
          <LabIcon name="move" />
        </button>
        <div v-if="specimen" class="playground-stage__zoom">
          <UiIconButton
            data-stage-zoom="out"
            size="sm"
            variant="ghost"
            surface="none"
            :label="localize(copy.zoomOut, locale)"
            :disabled="zoom <= minStageZoom"
            @click="adjustZoom(1 / stageZoomStepRatio)"
          >
            <LabIcon name="minus" />
          </UiIconButton>
          <UiSlider
            data-stage-zoom="range"
            class="playground-stage__zoom-range"
            :min="0"
            :max="stageZoomTrackSteps"
            :step="1"
            :model-value="zoomTrack"
            :aria-label="localize(copy.zoomRange, locale)"
            v-bind="zoomAria"
            @update:model-value="typeof $event === 'number' && queueZoom($event)"
            @change="typeof $event === 'number' && updateZoom($event)"
          />
          <UiButton
            data-stage-zoom="reset"
            size="sm"
            variant="ghost"
            class="playground-stage__zoom-value"
            :aria-label="localize(copy.zoomReset, locale)"
            :title="localize(copy.zoomReset, locale)"
            @click="resetZoom"
          >
            {{ Math.round(zoom) }}%
          </UiButton>
          <UiIconButton
            data-stage-zoom="in"
            size="sm"
            variant="ghost"
            surface="none"
            :label="localize(copy.zoomIn, locale)"
            :disabled="zoom >= maxStageZoom"
            @click="adjustZoom(stageZoomStepRatio)"
          >
            <LabIcon name="plus" />
          </UiIconButton>
          <span class="sr-only" role="status">
            {{ formatLocalized(copy.zoomStatus, locale, { zoom: Math.round(zoom) }) }}
          </span>
        </div>
      </div>
      <div class="playground-stage__background">
        <span v-if="!specimen" class="hidden sm:inline" aria-hidden="true">
          {{ localize(appCopy.stageBackground.caption, locale) }}
        </span>
        <UiSegmentedControl
          :aria-label="localize(appCopy.stageBackground.label, locale)"
          :model-value="props.background"
          :options="backgroundOptions"
          size="sm"
          shape="rounded"
          surface="auto"
          @update:model-value="emit('background', $event)"
        />
      </div>
    </div>

    <section
      v-if="specimen && family"
      :id="specimen.id"
      :key="specimen.id"
      v-page-entry
      tabindex="-1"
      aria-labelledby="stage-title"
      data-design-lab-region="specimen"
      class="playground-stage__specimen"
    >
      <header
        class="playground-stage__heading"
        data-neoverse-layout-handoff="stage-heading"
        data-neoverse-layout-handoff-resize
        data-neoverse-size-motion
      >
        <p class="text-label-sm font-label text-secondary">
          {{ localize(family.label, locale) }}
        </p>
        <h2
          id="stage-title"
          class="playground-stage__specimen-title text-heading font-heading tracking-heading text-primary"
        >
          {{ exampleTitle ?? localize(specimen.label, locale) }}
          <span
            v-if="!exampleTitle && specimenSecondary"
            class="playground-stage__title-secondary"
            lang="en"
            aria-hidden="true"
          >
            {{ specimenSecondary }}
          </span>
        </h2>
        <slot name="tools" />
      </header>
      <LabPreviewReveal
        :specimen="specimen"
        :family="family"
        :locale="locale"
        :pending="previewPending"
        :failed="previewFailed ?? false"
        class="playground-stage__specimen-content"
        data-neoverse-layout-handoff="stage-content"
        data-specimen-variant-region
        :data-neoverse-material="
          session?.supportsMaterialScope && session.materialScope !== 'inherit'
            ? session.materialScope
            : undefined
        "
        :style="contentStyle"
        :data-dragging="dragging || undefined"
        @wheel.ctrl="zoomWithWheel"
        @pointerdown="startStageDrag"
        @pointermove="dragMove"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
      >
        <slot><FocusedSpecimen /></slot>
      </LabPreviewReveal>
    </section>

    <LabOverviewHero
      v-else
      v-page-entry
      :locale="locale"
      :surface="props.surface"
      @navigate="emit('navigate', $event)"
    />
  </div>
</template>
