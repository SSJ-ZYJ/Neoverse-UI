<script setup lang="ts">
import { glassMaterial } from '@neoverse-ui/tokens';
import { UiCard, UiDivider, UiStack } from '@neoverse-ui/vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import MaterialLegend from '../materials/MaterialLegend.vue';
import CompositionSceneSet from './CompositionSceneSet.vue';
import ReducedTransparencyComposition from './ReducedTransparencyComposition.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition;
const modes = [
  { id: 'composition-standard-mode', copy: copy.previewModes.standard, scene: CompositionSceneSet },
  {
    id: 'composition-accessibility-mode',
    copy: copy.previewModes.accessibility,
    scene: ReducedTransparencyComposition,
  },
] as const;
</script>

<template>
  <UiStack :gap="6">
    <UiStack
      v-for="mode in modes"
      :id="mode.id"
      :key="mode.id"
      as="section"
      :gap="5"
      class="scroll-mt-24 min-w-0"
      :aria-labelledby="`${mode.id}-title`"
    >
      <UiStack as="header" :gap="1">
        <h3 :id="`${mode.id}-title`" class="text-title-sm font-title text-primary">
          {{ localize(mode.copy.label, props.locale) }}
        </h3>
        <p class="max-w-reading-wide text-body-sm text-secondary">
          {{ localize(mode.copy.description, props.locale) }}
        </p>
      </UiStack>
      <UiDivider class="my-0" />
      <component :is="mode.scene" :locale="props.locale" />
      <div
        v-if="mode.id === 'composition-accessibility-mode'"
        class="playground-reduced-transparency-preview"
        data-neoverse-material="glass"
      >
        <UiCard surface="glass-immersive" data-accessibility-surface="glass-immersive">
          {{ localize(glassMaterial.name, props.locale) }} ·
          {{ localize(glassMaterial.tiers.immersive, props.locale) }}
        </UiCard>
      </div>
      <MaterialLegend :locale="props.locale" />
    </UiStack>
  </UiStack>
</template>
