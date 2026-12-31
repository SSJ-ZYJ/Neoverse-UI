<script setup lang="ts">
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { vPageEntry } from '../../app/page-change';
import {
  appCopy,
  catalogueSecondary,
  type Locale,
  localize,
} from '../../content/playground-content';
import { vRails } from '../../runtime/scrollbars';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import type { SpecimenSession } from '../specimens/lab-specimen-config';
import LabPreviewReveal from '../stage/LabPreviewReveal.vue';
import { type StageBackground, stageBackgrounds } from '../stage/stage-background';

const props = defineProps<{
  locale: Locale;
  family: LabFamilyEntry | undefined;
  specimen: LabSpecimen | undefined;
  session: SpecimenSession | undefined;
  previewPending: boolean;
  previewFailed?: boolean;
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
</script>

<template>
  <div
    data-playground-page
    :data-docs-width="specimen?.width ?? 'reading'"
    :class="[
      'playground-docs mx-auto w-full',
      specimen?.width === 'wide' ? 'max-w-page' : 'max-w-reading-wide',
    ]"
  >
    <section
      v-if="specimen && family"
      :id="specimen.id"
      :key="specimen.id"
      v-page-entry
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
            <span class="text-label font-label text-secondary">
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
          <div
            v-if="props.background"
            v-rails:horizontal
            class="playground-scroll-strip playground-docs__backdrop"
          >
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
        <p v-if="description" class="max-w-reading-wide text-body-md text-secondary">
          {{ localize(description, locale) }}
        </p>
      </header>
      <LabPreviewReveal
        :specimen="specimen"
        :family="family"
        :locale="locale"
        :pending="previewPending"
        :failed="previewFailed ?? false"
        class="playground-docs__body"
        data-neoverse-layout-handoff="docs-body"
      >
        <FocusedSpecimen />
      </LabPreviewReveal>
    </section>
  </div>
</template>
