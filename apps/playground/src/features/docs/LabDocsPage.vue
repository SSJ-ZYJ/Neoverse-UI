<script setup lang="ts">
import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { UiSegmentedControl, UiSkeleton } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  appCopy,
  catalogueSecondary,
  type Locale,
  localize,
} from '../../content/playground-content';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import type { SpecimenSession } from '../specimens/lab-specimen-config';
import { type StageBackground, stageBackgrounds } from '../stage/stage-background';

const props = defineProps<{
  locale: Locale;
  family: LabFamilyEntry | undefined;
  specimen: LabSpecimen | undefined;
  session: SpecimenSession | undefined;
  previewPending: boolean;
  background?: StageBackground;
}>();
const emit = defineEmits<{
  background: [value: string];
}>();

const FocusedSpecimen = () => {
  const preview = props.specimen?.preview;
  return typeof preview === 'function'
    ? preview(props.locale)
    : props.session?.render(props.locale);
};

const secondary = computed(() =>
  props.specimen === undefined ? undefined : catalogueSecondary(props.specimen.label, props.locale),
);
const description = computed(() => props.specimen?.description ?? props.family?.description);
const backgroundOptions = computed(() =>
  stageBackgrounds.map((value) => ({
    value,
    label: localize(appCopy.stageBackground.options[value], props.locale),
  })),
);
const docsRef = ref<HTMLElement | null>(null);
let detachHeadingMotion: (() => void) | undefined;

onMounted(() => {
  if (docsRef.value !== null) {
    // The heading opts in with the shared size-motion marker; its copy wraps by
    // design, so it carries no compact label for the single-line lock.
    detachHeadingMotion = attachLayoutSizeMotion(docsRef.value);
  }
});

onBeforeUnmount(() => {
  detachHeadingMotion?.();
});
</script>

<template>
  <div
    ref="docsRef"
    data-playground-page
    :data-docs-width="specimen?.width ?? 'reading'"
    :class="[
      'playground-docs mx-auto w-full',
      specimen?.width === 'wide' ? 'max-w-page' : 'max-w-reading-wide',
    ]"
  >
    <section
      v-if="specimen"
      :id="specimen.id"
      :key="specimen.id"
      tabindex="-1"
      aria-labelledby="stage-title"
      data-design-lab-region="docs"
      class="playground-docs__page"
    >
      <header
        class="playground-docs__heading"
        data-neoverse-layout-handoff="docs-heading"
        data-neoverse-layout-handoff-resize
        data-neoverse-size-motion
      >
        <div class="playground-docs__heading-row">
          <div class="playground-docs__heading-copy">
            <span v-if="family" class="text-label font-label text-secondary">
              {{ localize(family.label, locale) }}
            </span>
            <h2 id="stage-title" class="playground-docs__title font-heading text-primary">
              {{ localize(specimen.label, locale) }}
              <span
                v-if="secondary"
                class="playground-docs__title-secondary"
                lang="en"
                aria-hidden="true"
              >
                {{ secondary }}
              </span>
            </h2>
          </div>
          <div v-if="props.background" class="playground-scroll-strip playground-docs__backdrop">
            <UiSegmentedControl
              :aria-label="localize(appCopy.stageBackground.label, locale)"
              :model-value="props.background"
              :options="backgroundOptions"
              size="sm"
              surface="auto"
              @update:model-value="emit('background', $event)"
            />
          </div>
        </div>
        <p v-if="description" class="max-w-reading-wide text-body-md text-secondary">
          {{ localize(description, locale) }}
        </p>
      </header>
      <div
        class="playground-docs__body"
        data-neoverse-layout-handoff="docs-body"
        :aria-busy="previewPending || undefined"
      >
        <template v-if="previewPending">
          <p role="status" class="sr-only">
            {{ localize(appCopy.loadingPreview, locale) }}
          </p>
          <div class="playground-startup__docs-stack" aria-hidden="true">
            <div v-for="card in 2" :key="card" class="playground-startup__docs-card">
              <UiSkeleton
                variant="title"
                effect="pulse"
                :lines="1"
                width="34%"
                class="text-title-sm font-title"
              />
              <UiSkeleton effect="pulse" :lines="2" class="text-body-sm" />
              <div class="playground-startup__docs-grid">
                <UiSkeleton
                  variant="rect"
                  effect="pulse"
                  width="100%"
                  height="6.5rem"
                  radius="var(--neoverse-radius-control)"
                />
                <UiSkeleton
                  variant="rect"
                  effect="pulse"
                  width="100%"
                  height="6.5rem"
                  radius="var(--neoverse-radius-control)"
                />
              </div>
            </div>
          </div>
        </template>
        <FocusedSpecimen v-else />
      </div>
    </section>
  </div>
</template>
