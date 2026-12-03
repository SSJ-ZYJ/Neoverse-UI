<script setup lang="ts">
import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { UiButton, UiIconButton, UiSegmentedControl, UiSkeleton, UiSlider } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  appCopy,
  catalogueSecondary,
  formatLocalized,
  type Locale,
  localize,
  localized,
} from '../../content/playground-content';
import {
  browsableSpecimensForFamily,
  type LabFamilyEntry,
  type LabSpecimen,
  labFamilies,
  type SpecimenId,
} from '../catalogue/lab-modules';
import type { SpecimenSession } from '../specimens/lab-specimen-config';
import LabIcon from '../workspace/LabIcon.vue';
import LabOverviewHero from '../workspace/LabOverviewHero.vue';
import type { ShowcaseSurface } from '../workspace/showcase-surface';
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
  background: StageBackground;
  surface: ShowcaseSurface;
}>();
const emit = defineEmits<{
  navigate: [specimen: SpecimenId];
  background: [value: string];
  surface: [value: string];
}>();
const FocusedSpecimen = () => {
  const preview = props.specimen?.preview;
  return typeof preview === 'function'
    ? preview(props.locale)
    : props.session?.render(props.locale);
};

const copy = {
  summary: localized('{families} families · {pages} pages', '{families} 个分类 · {pages} 个页面'),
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
const overviewSummary = computed(() =>
  formatLocalized(copy.summary, props.locale, {
    families: labFamilies.length,
    pages: labFamilies.reduce(
      (total, family) => total + browsableSpecimensForFamily(family.id).length,
      0,
    ),
  }),
);
const stageRef = ref<HTMLElement | null>(null);
let detachHeadingMotion: (() => void) | undefined;

onMounted(() => {
  if (stageRef.value !== null) {
    // Stage headings opt in with the shared size-motion marker; they carry
    // wrapping copy, so no compact label is locked during the resize.
    detachHeadingMotion = attachLayoutSizeMotion(stageRef.value);
  }
});

onBeforeUnmount(() => {
  detachHeadingMotion?.();
});
</script>

<template>
  <div
    ref="stageRef"
    data-playground-page
    class="playground-stage"
    :class="{
      'playground-stage--focused': specimen,
      'playground-stage--composition': specimen?.kind === 'composition',
    }"
  >
    <div class="playground-stage__chrome" data-neoverse-layout-handoff="stage-chrome">
      <div class="playground-stage__identity">
        <p class="playground-stage__label text-label-sm font-label text-secondary">
          <span aria-hidden="true" />
          {{ localize(appCopy.previewStage, locale) }}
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
      <UiSegmentedControl
        :aria-label="localize(appCopy.stageBackground.label, locale)"
        :model-value="props.background"
        :options="backgroundOptions"
        surface="auto"
        @update:model-value="emit('background', $event)"
      />
    </div>

    <section
      v-if="specimen"
      :id="specimen.id"
      :key="specimen.id"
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
        <p v-if="family" class="text-label-sm font-label text-secondary">
          {{ localize(family.label, locale) }}
        </p>
        <h2
          id="stage-title"
          class="playground-stage__specimen-title text-heading font-heading tracking-heading text-primary"
        >
          {{ localize(specimen.label, locale) }}
          <span
            v-if="specimenSecondary"
            class="playground-stage__title-secondary"
            lang="en"
            aria-hidden="true"
          >
            {{ specimenSecondary }}
          </span>
        </h2>
      </header>
      <div
        class="playground-stage__specimen-content"
        data-neoverse-layout-handoff="stage-content"
        data-specimen-variant-region
        :data-neoverse-material="
          session?.supportsMaterialScope && session.materialScope !== 'inherit'
            ? session.materialScope
            : undefined
        "
        :style="contentStyle"
        :aria-busy="previewPending || undefined"
        :data-dragging="dragging || undefined"
        @wheel.ctrl="zoomWithWheel"
        @pointerdown="startStageDrag"
        @pointermove="dragMove"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
      >
        <template v-if="previewPending">
          <p role="status" class="sr-only">
            {{ localize(appCopy.loadingPreview, locale) }}
          </p>
          <div class="playground-startup__specimen-box" aria-hidden="true">
            <UiSkeleton
              variant="title"
              effect="pulse"
              :lines="1"
              width="48%"
              class="text-title-sm"
            />
            <UiSkeleton variant="text" effect="pulse" :lines="1" width="74%" class="text-body-sm" />
          </div>
        </template>
        <FocusedSpecimen v-else />
      </div>
    </section>

    <LabOverviewHero
      v-else
      :locale="locale"
      :surface="props.surface"
      :summary="overviewSummary"
      @navigate="emit('navigate', $event)"
      @surface="emit('surface', $event)"
    />
  </div>
</template>
