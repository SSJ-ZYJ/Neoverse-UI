<script setup lang="ts">
import { glassMaterial, materialCatalog } from '@neoverse-ui/tokens';
import { UiButton, UiSurface } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { appCopy, type Locale, localize } from '../../content/playground-content';
import type { SpecimenId } from '../catalogue/lab-modules';
import LabIcon from './LabIcon.vue';
import { isShowcaseSurface, type SampleSurface, showcaseTiers } from './showcase-surface';

const props = defineProps<{ locale: Locale; surface: SampleSurface }>();
const emit = defineEmits<{ navigate: [specimen: SpecimenId] }>();
const name = computed(() =>
  isShowcaseSurface(props.surface) ? glassMaterial.name : materialCatalog[props.surface].name,
);
const tier = computed(() =>
  isShowcaseSurface(props.surface) ? glassMaterial.tiers[showcaseTiers[props.surface]] : undefined,
);
</script>

<template>
  <section data-overview-hero aria-labelledby="stage-title" class="playground-overview-hero">
    <slot>
      <header
        class="playground-stage__heading playground-overview-hero__intro"
        data-neoverse-layout-handoff="hero-intro"
        data-neoverse-layout-handoff-resize
        data-neoverse-size-motion
      >
        <h2 id="stage-title" tabindex="-1" data-stage-heading class="text-primary">
          {{ localize(appCopy.overview.compare, locale) }}
        </h2>
        <p class="text-secondary">{{ localize(appCopy.overview.compareHint, locale) }}</p>
        <div class="playground-overview-hero__actions">
          <UiButton
            size="md"
            data-overview-link="controls-button"
            @click="emit('navigate', 'controls-button')"
          >
            {{ localize(appCopy.overview.button, locale) }}
            <template #trailing><LabIcon name="arrow-right" /></template>
          </UiButton>
          <UiButton
            data-overview-link="materials-surface"
            size="md"
            variant="ghost"
            surface="none"
            @click="emit('navigate', 'materials-surface')"
          >
            {{ localize(appCopy.overview.surface, locale) }}
          </UiButton>
        </div>
      </header>
    </slot>
    <div class="playground-overview-hero__stage" data-neoverse-layout-handoff="hero-stage">
      <UiSurface
        :surface="surface"
        data-neoverse-surface-hover="static"
        content-overflow="visible"
        class="playground-overview-hero__sample"
      >
        <div class="playground-overview-hero__engraving" aria-hidden="true">
          <span class="playground-shell__brand-wordmark" />
          <LabIcon name="layers" />
        </div>
        <div class="playground-overview-hero__caption">
          <h3>
            {{ localize(name, locale) }}
            <span v-if="locale === 'zh'" lang="en" aria-hidden="true">{{ name.en }}</span>
          </h3>
          <span v-if="tier">{{ localize(tier, locale) }}</span>
        </div>
      </UiSurface>
    </div>
  </section>
</template>
