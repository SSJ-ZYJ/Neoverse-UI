<script setup lang="ts">
import { UiBadge, UiControlSurface, UiSegmentedControl } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import {
  type ControlClusterConfiguration,
  type ControlClusterMode,
  controlClusterMode,
  controlClusterPresets,
} from '../composition-settings';

const props = withDefaults(
  defineProps<LabModuleProps & { configuration?: Readonly<ControlClusterConfiguration> }>(),
  { configuration: () => controlClusterPresets[0].props },
);
const mode = defineModel<ControlClusterMode>({ default: controlClusterPresets[0].state.mode });
const copy = moduleCopy.composition.scenes.controlCluster;
const options = computed(() =>
  controlClusterMode.options.map(({ value, label }) => ({
    value,
    label: localize(label, props.locale),
  })),
);
</script>

<template>
  <UiControlSurface
    :surface="props.configuration.surface"
    class="playground-composition-density w-full *:flex-wrap *:justify-between"
    :class="props.configuration.compact ? '*:gap-2' : '*:gap-3'"
    :data-compact="props.configuration.compact || undefined"
    data-composition-surface
  >
    <div class="flex flex-wrap items-center gap-2">
      <LabIcon name="folder" class="text-accent-primary" />
      <h3 class="text-label-lg font-label text-primary">
        {{ localize(copy.workspace, props.locale) }}
      </h3>
      <UiBadge v-if="props.configuration.showStatus" size="sm" data-specimen-status>
        {{ localize(copy.views[mode], props.locale) }}
      </UiBadge>
    </div>
    <UiSegmentedControl
      v-model="mode"
      surface="none"
      :aria-label="localize(copy.modesLabel, props.locale)"
      :options="options"
    />
  </UiControlSurface>
</template>
