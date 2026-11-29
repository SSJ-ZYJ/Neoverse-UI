<script setup lang="ts">
import type { Material } from '@neoverse-ui/tokens';
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { frameView } from '../../app/frame-state';
import { type Locale, localize, localized } from '../../content/playground-content';
import { comparisonMaterials } from '../../runtime/preference-segments';
import CoreMaterialPreview from './CoreMaterialPreview.vue';

type CoreBackdrop = 'optical' | 'solid' | 'texture' | 'gradient';

const props = withDefaults(
  defineProps<{
    locale: Locale;
    mode?: 'all' | Material;
  }>(),
  {
    mode: 'all',
  },
);

const copy = {
  backdropLabel: localized('Comparison backdrop', '对照背景'),
  hint: localized(
    'Solid, Frosted, and Aurora Glass share one backdrop below. Switch backdrops to inspect opacity, diffusion, and edge light together.',
    '实体、磨砂与极光玻璃共用同一对照背景；切换背景即可直观比较不透明层级、漫反射模糊与光学边缘的差异。',
  ),
  backdrops: {
    optical: localized('Optical', '光场点阵'),
    solid: localized('Canvas', '纯色画布'),
    texture: localized('Texture', '几何纹理'),
    gradient: localized('Gradient', '极光渐变'),
  },
} as const;

const backdrop = ref<CoreBackdrop>('optical');
const backdropOptions = computed(() =>
  (['optical', 'solid', 'texture', 'gradient'] as const).map((value) => ({
    value,
    label: localize(copy.backdrops[value], props.locale),
  })),
);

const visibleModes = computed(() =>
  comparisonMaterials.filter((item) => props.mode === 'all' || props.mode === item),
);
</script>

<template>
  <div class="grid w-full min-w-0 gap-3" data-core-comparison>
    <div v-if="!frameView" class="flex min-w-0 flex-wrap items-center justify-between gap-3">
      <p class="max-w-reading text-caption text-secondary">
        {{ localize(copy.hint, props.locale) }}
      </p>
      <div class="playground-scroll-strip">
        <UiSegmentedControl
          v-model="backdrop"
          data-core-backdrop-control
          size="sm"
          surface="auto"
          :aria-label="localize(copy.backdropLabel, props.locale)"
          :options="backdropOptions"
        />
      </div>
    </div>

    <div class="playground-core-stage rounded-card p-3 sm:p-4" :data-core-backdrop="backdrop">
      <div
        class="grid w-full min-w-0 gap-3"
        :class="props.mode === 'all' && 'playground-core-material-grid'"
      >
        <CoreMaterialPreview
          v-for="item in visibleModes"
          :key="item"
          :mode="item"
          :locale="props.locale"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.playground-core-stage {
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  transition: background-color var(--neoverse-motion-state-duration)
    var(--neoverse-motion-state-easing);
}

.playground-core-stage[data-core-backdrop='optical'] {
  background:
    var(--neoverse-playground-stage-optical-field), var(--neoverse-playground-stage-underlay),
    var(--neoverse-color-surface-canvas);
  background-size: var(--neoverse-playground-stage-optical-size);
}

.playground-core-stage[data-core-backdrop='solid'] {
  background: var(--neoverse-material-solid-canvas);
}

.playground-core-stage[data-core-backdrop='texture'] {
  background:
    repeating-linear-gradient(
      45deg,
      transparent 0 10px,
      color-mix(in srgb, var(--neoverse-color-accent-primary) 16%, transparent) 10px 12px
    ),
    repeating-linear-gradient(
      -45deg,
      transparent 0 18px,
      color-mix(in srgb, var(--neoverse-color-accent-secondary) 18%, transparent) 18px 20px
    ),
    radial-gradient(
      circle at 20% 24%,
      color-mix(in srgb, var(--neoverse-color-accent-tertiary) 28%, transparent),
      transparent 48%
    ),
    var(--neoverse-color-surface-canvas);
}

.playground-core-stage[data-core-backdrop='gradient'] {
  background-color: var(--neoverse-color-surface-canvas);
  background-image: var(--neoverse-playground-stage-color-field);
}

.playground-core-stage :deep(.playground-core-material) {
  background: transparent;
}

@media (prefers-reduced-motion: reduce) {
  .playground-core-stage {
    transition: none;
  }
}
</style>
