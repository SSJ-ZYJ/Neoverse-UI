<script setup lang="ts">
import { cssVariables, glassMaterial } from '@neoverse-ui/tokens';
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { appCopy, type Locale, localize } from '../../content/playground-content';
import type { LabSpecimen } from '../catalogue/lab-modules';
import LabIcon from '../workspace/LabIcon.vue';
import {
  isShowcaseSurface,
  type SampleSurface,
  showcaseSurfaces,
  showcaseTiers,
} from '../workspace/showcase-surface';

const props = defineProps<{
  locale: Locale;
  sample: LabSpecimen;
  surface: SampleSurface;
  packages: readonly string[];
}>();
const emit = defineEmits<{ surface: [value: string] }>();
const copy = appCopy.overview;
const tiers = computed(() =>
  showcaseSurfaces.map((value) => ({
    value,
    label: localize(glassMaterial.tiers[showcaseTiers[value]], props.locale),
  })),
);

// Read the preset tokens, not the transient filter during an appearance transition.
const optics = computed(() => {
  const { material } = cssVariables;
  const tokens = isShowcaseSurface(props.surface)
    ? material.glass[showcaseTiers[props.surface]]
    : props.surface === 'solid'
      ? material.surface.solid
      : { blur: material.frosted.blur.panel, saturation: material.frosted.saturation.standard };
  const style = getComputedStyle(document.documentElement);
  return {
    blur: style.getPropertyValue(tokens.blur).trim().replace('px', ' px'),
    saturation: style.getPropertyValue(tokens.saturation).trim(),
  };
});
</script>

<template>
  <section
    aria-labelledby="inspector-information"
    data-neoverse-layout-handoff="inspector-info"
    data-neoverse-layout-handoff-resize
    data-neoverse-size-motion
  >
    <h3 id="inspector-information">{{ localize(appCopy.overview.current, locale) }}</h3>
    <p class="playground-overview-inspector__name">
      {{ localize(sample.label, locale) }}
      <span v-if="locale === 'zh'" lang="en" aria-hidden="true">{{ sample.label.en }}</span>
    </p>
    <dl>
      <dt>{{ localize(copy.api, locale) }}</dt>
      <dd><code>{{ sample.apiNames[0] }}</code></dd>
      <dt>{{ localize(copy.preset, locale) }}</dt>
      <dd><code>{{ surface }}</code></dd>
    </dl>
  </section>
  <section aria-labelledby="inspector-optics" data-neoverse-layout-handoff="inspector-props">
    <h3 id="inspector-optics">
      {{
        localize(
          isShowcaseSurface(surface) ? appCopy.overview.tier : appCopy.overview.optics,
          locale,
        )
      }}
    </h3>
    <UiSegmentedControl
      v-if="isShowcaseSurface(surface)"
      data-overview-tier
      :aria-label="localize(appCopy.overview.tier, locale)"
      :model-value="surface"
      :options="tiers"
      size="sm"
      shape="rounded"
      surface="auto"
      stretch
      @update:model-value="emit('surface', $event)"
    />
    <dl>
      <dt>{{ localize(copy.blur, locale) }}</dt>
      <dd>{{ optics.blur }}</dd>
      <dt>{{ localize(copy.saturation, locale) }}</dt>
      <dd>{{ optics.saturation }}</dd>
    </dl>
  </section>
  <section aria-labelledby="inspector-packages">
    <h3 id="inspector-packages">{{ localize(appCopy.inspector.packages, locale) }}</h3>
    <p v-for="name in packages" :key="name" class="playground-overview-inspector__package">
      <LabIcon name="package" /><code>{{ name }}</code>
    </p>
  </section>
  <p class="playground-overview-inspector__hint">
    <LabIcon name="inspector" />{{ localize(copy.hint, locale) }}
  </p>
</template>
