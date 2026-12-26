<script setup lang="ts">
import {
  UiBadge,
  UiButton,
  UiIconButton,
  UiSegmentedControl,
  UiStack,
  UiSurface,
} from '@neoverse-ui/vue';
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

const props = defineProps<
  LabModuleProps & { configuration?: Readonly<ControlClusterConfiguration> }
>();
const configuration = computed(() => props.configuration ?? controlClusterPresets[0].props);
const mode = defineModel<ControlClusterMode>({ default: controlClusterPresets[0].state.mode });
const copy = moduleCopy.composition.scenes.controlCluster;
const options = computed(() =>
  controlClusterMode.options.map(({ value, label }) => ({
    value,
    label: localize(label, props.locale),
  })),
);

function selectMode(value: string): void {
  const choice = controlClusterMode.options.find((option) => option.value === value);
  if (choice) mode.value = choice.value;
}
</script>

<template>
  <UiSurface
    :surface="props.configuration?.surface ?? 'auto'"
    class="playground-composition-density rounded-card"
    :data-compact="configuration.compact || undefined"
    data-composition-surface
  >
    <UiStack
      :gap="configuration.compact ? 2 : 3"
      :data-density="configuration.compact ? 'compact' : 'comfortable'"
    >
      <UiStack direction="row" :gap="2" class="flex-wrap items-start justify-between">
        <UiStack :gap="1">
          <p class="text-caption text-muted">Neoverse UI</p>
          <h4 class="text-label font-label text-primary">
            {{ localize(copy.workspace, props.locale) }}
          </h4>
        </UiStack>
        <UiStack direction="row" :gap="2" class="items-center">
          <UiBadge v-if="configuration.showStatus" variant="success" data-specimen-status>
            {{ localize(copy.status, props.locale) }}
          </UiBadge>
          <UiIconButton variant="ghost" size="sm" :label="localize(copy.more, props.locale)">
            <LabIcon name="menu" />
          </UiIconButton>
        </UiStack>
      </UiStack>

      <UiStack direction="row" :gap="2" class="flex-wrap items-center">
        <UiSegmentedControl
          :model-value="mode"
          class="shrink-0"
          surface="none"
          :aria-label="localize(copy.modesLabel, props.locale)"
          :options="options"
          @update:model-value="selectMode"
        />
        <UiButton size="sm">
          {{ localize(copy.apply, props.locale) }}
        </UiButton>
      </UiStack>
    </UiStack>
  </UiSurface>
</template>
