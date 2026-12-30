<script setup lang="ts">
import { glassRendererAttribute } from '@neoverse-ui/glass-runtime';
import type { Material } from '@neoverse-ui/tokens';
import { UiCard } from '@neoverse-ui/vue';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { type Locale, localize, localized } from '../../content/playground-content';
import { comparisonMaterials, materialNames } from '../../runtime/preference-segments';
import { resolvedTheme } from '../../runtime/theme-state';

const corners = ['round', 'continuous'] as const;
type Corner = (typeof corners)[number];
type CornerPair = Partial<Record<Corner, Corner>>;

const props = defineProps<{ locale: Locale }>();
const copy = {
  round: localized('Round', '圆弧圆角'),
  continuous: localized('Continuous', '连续曲率圆角'),
  browserFallback: localized(
    'Both use round corners because this browser lacks continuous corner support.',
    '浏览器不支持连续曲率圆角，两张卡片均使用圆弧圆角。',
  ),
  rendererFallback: localized(
    'Continuous falls back to Round with the current renderer.',
    '当前渲染器下，连续曲率圆角回退为圆弧圆角。',
  ),
} as const;

const stage = ref<HTMLElement>();
const effective = ref<Partial<Record<Material, CornerPair>>>({});
const continuousShape = 'superellipse(1.58496)';
const supportsContinuous =
  typeof CSS !== 'undefined' && CSS.supports('corner-shape', continuousShape);
let rendererObserver: MutationObserver | undefined;

function measureCorners() {
  if (!stage.value) return;
  for (const material of comparisonMaterials) {
    const scope = stage.value.querySelector(`[data-core-material="${material}"]`);
    if (!scope) continue;
    effective.value[material] ??= {};
    const shapes = effective.value[material];
    for (const corner of corners) {
      const card = scope.querySelector(`[data-core-corner="${corner}"]`);
      if (!card) continue;
      const shape = getComputedStyle(card).getPropertyValue('corner-top-left-shape');
      shapes[corner] = shape === continuousShape ? 'continuous' : 'round';
    }
  }
}

onMounted(() => {
  measureCorners();
  rendererObserver = new MutationObserver(measureCorners);
  rendererObserver.observe(document.documentElement, {
    attributeFilter: [glassRendererAttribute],
  });
});
watch(resolvedTheme, measureCorners, { flush: 'post' });
onBeforeUnmount(() => rendererObserver?.disconnect());
</script>

<template>
  <div ref="stage" class="playground-core-material-grid grid min-w-0 gap-3">
    <section
      v-for="item in comparisonMaterials"
      :key="item"
      :data-neoverse-material="item"
      :data-core-material="item"
      class="playground-core-material grid min-w-0 content-start gap-3 rounded-card p-3"
    >
      <h3 class="text-label font-label text-primary">
        {{ localize(materialNames[item], props.locale) }}
      </h3>
      <div class="grid min-w-0 gap-2">
        <div class="grid grid-cols-2 gap-3">
          <div
            v-for="corner in corners"
            :key="corner"
            class="grid min-w-0"
            :class="{ 'playground-corner-round': corner === 'round' }"
          >
            <UiCard
              :data-core-corner="corner"
              :data-core-corner-effective="effective[item]?.[corner]"
              class="grid min-h-24 min-w-0 content-center gap-1 rounded-panel p-2 text-center wrap-anywhere"
            >
              <span class="text-label font-label text-primary">
                {{ localize(copy[corner], props.locale) }}
              </span>
              <code v-if="effective[item]?.[corner]" class="text-caption text-secondary">{{
                effective[item]?.[corner] === 'continuous' ? 'x³ + y³ = 1' : 'x² + y² = 1'
              }}</code>
            </UiCard>
          </div>
        </div>
        <p
          v-if="effective[item]?.continuous === 'round'"
          class="text-caption text-secondary"
          data-core-corner-fallback
        >
          {{
            localize(
              supportsContinuous ? copy.rendererFallback : copy.browserFallback,
              props.locale,
            )
          }}
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.playground-corner-round {
  --neoverse-corner-shape: var(--neoverse-corner-round);
}
</style>
