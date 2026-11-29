<script setup lang="ts">
import {
  getSurfaceClass,
  type SurfacePreset,
  UiSegmentedControl,
  UiSurface,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { frameView } from '../../app/frame-state';
import { appCopy, localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { glassVariantLabels, type glassVariants } from '../foundations/lab-data';
import MaterialBackdrop from './MaterialBackdrop.vue';

const props = defineProps<LabModuleProps>();
const backdropMode = ref<'canvas' | 'gradient' | 'optical'>('optical');
const backdropOptions = computed(() =>
  (['canvas', 'gradient', 'optical'] as const).map((value) => ({
    value,
    label: localize(appCopy.stageBackground.options[value], props.locale),
  })),
);
const presets: readonly SurfacePreset[] = [
  'none',
  'solid',
  'subtle',
  'elevated',
  'inset',
  'frosted',
  'glass-subtle',
  'glass-elevated',
  'glass-immersive',
];
const glassLabels = {
  'glass-subtle': glassVariantLabels.subtle,
  'glass-elevated': glassVariantLabels.elevated,
  'glass-immersive': glassVariantLabels.immersive,
} as const;
const glassPresetVariants = {
  'glass-subtle': 'subtle',
  'glass-elevated': 'elevated',
  'glass-immersive': 'immersive',
} as const satisfies Record<string, (typeof glassVariants)[number]>;
const copy = {
  description: localized(
    'Every sample is a real UiSurface instance. The displayed class is the shared implementation behind the semantic preset.',
    '每个示例都是真实的 UiSurface 实例；下方类名是对应语义预设所复用的共享实现。',
  ),
  backdropLabel: localized('Preset backdrop', '预设背景'),
} as const;
</script>

<template>
  <div class="grid min-w-0 gap-4">
    <MaterialBackdrop data-glass-preview-stage>
      <div class="grid gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="max-w-container-lg text-caption text-secondary">
            {{ localize(copy.description, props.locale) }}
          </p>
          <UiSegmentedControl
            v-if="!frameView"
            v-model="backdropMode"
            :aria-label="localize(copy.backdropLabel, props.locale)"
            :options="backdropOptions"
            surface="auto"
          />
        </div>
        <div
          class="playground-presets-stage playground-token-grid rounded-card"
          :data-presets-backdrop="frameView ? undefined : backdropMode"
        >
          <UiSurface
            v-for="preset in presets"
            :key="preset"
            :surface="preset"
            class="grid min-h-32 content-between gap-3 rounded-card p-5"
            :data-surface-preset="preset"
            :data-glass-variant="
              preset in glassPresetVariants
                ? glassPresetVariants[preset as keyof typeof glassPresetVariants]
                : undefined
            "
          >
            <h3 class="text-label font-label text-primary">
              {{
                preset in glassLabels
                  ? localize(glassLabels[preset as keyof typeof glassLabels], props.locale)
                  : preset
              }}
            </h3>
            <code class="text-code text-secondary">
              {{ getSurfaceClass(preset) || '(no material class)' }}
            </code>
          </UiSurface>
        </div>
      </div>
    </MaterialBackdrop>
  </div>
</template>

<style scoped>
.playground-presets-stage[data-presets-backdrop] {
  padding: var(--neoverse-space-4);
}

.playground-presets-stage[data-presets-backdrop='gradient'] {
  background-color: var(--neoverse-color-surface-canvas);
  background-image: var(--neoverse-playground-stage-color-field);
}

.playground-presets-stage[data-presets-backdrop='optical'] {
  background:
    var(--neoverse-playground-stage-optical-field), var(--neoverse-playground-stage-underlay),
    var(--neoverse-color-surface-canvas);
  background-size: var(--neoverse-playground-stage-optical-size);
}
</style>
