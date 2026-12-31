<script setup lang="ts">
import type { Material } from '@neoverse-ui/tokens';
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { appCopy, type Locale } from '../../content/playground-content';
import { materialSegments } from '../../runtime/preference-segments';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import RecipePreview from '../usage/RecipePreview.vue';
import type { Usage } from '../usage/usage';
import ExampleTabs from './ExampleTabs.vue';
import SitePreview from './SitePreview.vue';

const props = defineProps<{
  locale: Locale;
  specimen: LabSpecimen;
  family: LabFamilyEntry;
  example: Usage | undefined;
  material: Material;
  playground: string;
}>();
const emit = defineEmits<{ material: [value: string] }>();
const canvas = props.specimen.canvas ?? props.family.canvas;
</script>

<template>
  <ExampleTabs
    :locale="locale"
    :data-canvas="canvas"
    :example="example"
    :playground="playground"
  >
    <template #material>
      <UiSegmentedControl
        size="sm"
        shape="rounded"
        :options="materialSegments(locale)"
        :aria-label="appCopy.materialLabel[locale]"
        :model-value="material"
        @update:model-value="emit('material', $event)"
      />
    </template>
    <div v-if="example" class="playground-docs__body library-preview">
      <RecipePreview :id="specimen.id" :locale="locale" />
    </div>
    <SitePreview v-else :specimen="specimen" :family="family" :locale="locale" />
  </ExampleTabs>
</template>
