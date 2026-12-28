<script setup lang="ts">
import { UiGrid, UiSegmentedControl, UiStack } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { comparisonMaterials, materialNames } from '../../runtime/preference-segments';
import { type ProjectCardConfiguration, projectCardPresets } from './composition-settings';
import ProjectCard from './scenes/ProjectCard.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition.previewModes.accessibility;
const content = ref<ProjectCardConfiguration['content']>('overview');
const configuration = computed(() => ({ ...projectCardPresets[0].props, content: content.value }));
const options = computed(() => [
  { value: 'overview', label: localize(copy.summary, props.locale) },
  { value: 'detailed', label: localize(copy.details, props.locale) },
]);
</script>

<template>
  <UiStack
    :gap="5"
    class="playground-reduced-transparency-preview"
    data-composition-mode="accessibility"
  >
    <div class="flex flex-wrap items-center gap-3">
      <span class="text-label font-label text-secondary">{{
        localize(copy.toolbarTitle, props.locale)
      }}</span>
      <UiSegmentedControl
        v-model="content"
        :aria-label="localize(copy.toolbarTitle, props.locale)"
        :options="options"
      />
    </div>
    <UiGrid min-column-width="17rem" :gap="4">
      <UiStack
        v-for="material in comparisonMaterials"
        :key="material"
        :gap="2"
        :data-neoverse-material="material"
      >
        <h3 class="text-label-lg font-label text-primary">
          {{ localize(materialNames[material], props.locale) }}
        </h3>
        <ProjectCard
          :locale="props.locale"
          :configuration="configuration"
          :data-accessibility-surface="material"
          class="grow"
        />
      </UiStack>
    </UiGrid>
  </UiStack>
</template>
