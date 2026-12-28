<script setup lang="ts">
import type { GridSpan, LayoutAlign, LayoutJustify, SpaceToken } from '@neoverse-ui/tokens';
import {
  UiBadge,
  UiButton,
  UiContainer,
  UiGrid,
  UiGridItem,
  UiSegmentedControl,
  UiSlider,
  UiStack,
  UiSurface,
} from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { type Locale, localize, localized } from '../../content/locale';
import {
  layoutColumns,
  layoutDirection,
  layoutItems,
  layoutSpacing,
} from '../../fixtures/layout-primitives';
import './layout-demo.css';
import { attachPresetLayoutMotion } from './preset-layout-motion';

const props = defineProps<{ locale: Locale }>();

const sandboxWidth = ref(56);
const featuredSpan = ref<string>('2');
const stackJustify = ref<LayoutJustify>('between');
const gridAlign = ref<LayoutAlign>('stretch');
const sandboxGap = ref<string>('4');
const sandboxMotionRoot = ref<HTMLElement>();
let sandboxMotion: ReturnType<typeof attachPresetLayoutMotion> | undefined;

onMounted(() => {
  if (sandboxMotionRoot.value)
    sandboxMotion = attachPresetLayoutMotion(
      sandboxMotionRoot.value,
      '[data-contract-layout-span-grid]',
    );
});
onBeforeUnmount(() => sandboxMotion?.dispose());

watch([featuredSpan, gridAlign, stackJustify, sandboxGap], async () => {
  sandboxMotion?.capture();
  await nextTick();
  sandboxMotion?.reconcile();
});

const resolvedSpan = computed<GridSpan>(() =>
  featuredSpan.value === 'full' ? 'full' : (Number(featuredSpan.value) as GridSpan),
);
const resolvedGap = computed<SpaceToken>(() => Number(sandboxGap.value) as SpaceToken);

const copy = {
  fixed: localized('Fixed columns', '固定列数'),
  fixedDetail: localized(
    'One, two, or three columns at viewport breakpoints.',
    '随视口断点切换为一列、两列或三列。',
  ),
  auto: localized('Auto-fit columns', '自动填列'),
  autoDetail: localized(
    'Fit as many 16rem tracks as the available space allows.',
    '按可用空间排列，优先容纳更多 16rem 宽的列。',
  ),
  stack: localized('Stack direction', '堆叠方向'),
  stackDetail: localized(
    'Vertical on narrow screens, horizontal on wider screens.',
    '窄屏纵向堆叠，宽屏横向排列。',
  ),
  sandbox: localized('Interactive grid span & utilities', '交互式跨列、对齐与布局工具'),
  sandboxDetail: localized(
    'Resize the container and adjust responsive spans, alignment, distribution, aspect ratio, and container visibility.',
    '拖动容器宽度并实时调整网格跨列、对齐分布、宽高比与容器响应可见性。',
  ),
  width: localized('Container width', '容器宽度'),
  spanLabel: localized('Featured span', '主项跨列'),
  alignLabel: localized('Grid align', '网格对齐'),
  justifyLabel: localized('Stack distribute', '堆叠分布'),
  gapLabel: localized('Gap token', '间距令牌'),
  wideOnly: localized('Visible >= md container', '容器 >= 40rem 可见'),
  compactOnly: localized('Compact container < md', '窄容器 < 40rem'),
  featuredTitle: localized('Featured card (UiGridItem)', '主卡片（UiGridItem）'),
  ratioNote: localized('16:9 CSS-first aspect frame', '16:9 纯 CSS 宽高比容器'),
};
</script>

<template>
  <UiContainer as="section" width="full" :padded="false" data-contract-layout>
    <UiStack :gap="4">
      <section class="layout-demo-panel">
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.fixed, props.locale) }}</h4>
          <p>{{ localize(copy.fixedDetail, props.locale) }}</p>
        </header>
        <UiGrid :columns="layoutColumns" :gap="layoutSpacing" data-contract-layout-fixed>
          <UiButton
            variant="secondary"
            v-for="(item, index) in layoutItems"
            :key="item.en"
            type="button"
            class="layout-demo-tile"
          >
            <span aria-hidden="true" class="layout-demo-index">0{{ index + 1 }}</span>
            {{ localize(item, props.locale) }}
          </UiButton>
        </UiGrid>
      </section>
      <section class="layout-demo-panel" data-layout-demo-tone="neutral">
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.auto, props.locale) }}</h4>
          <p>{{ localize(copy.autoDetail, props.locale) }}</p>
        </header>
        <UiGrid min-column-width="16rem" :gap="layoutSpacing" data-contract-layout-auto>
          <UiSurface
            surface="auto"
            v-for="(item, index) in layoutItems"
            :key="item.en"
            class="layout-demo-tile"
          >
            <span aria-hidden="true" class="layout-demo-index">0{{ index + 1 }}</span>
            <span>{{ localize(item, props.locale) }}</span>
          </UiSurface>
        </UiGrid>
      </section>
      <section class="layout-demo-panel" data-layout-demo-tone="neutral">
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.stack, props.locale) }}</h4>
          <p>{{ localize(copy.stackDetail, props.locale) }}</p>
        </header>
        <UiStack :direction="layoutDirection" :gap="layoutSpacing" data-contract-layout-stack>
          <UiSurface
            surface="auto"
            v-for="item in layoutItems.slice(0, 2)"
            :key="item.en"
            class="layout-demo-tile"
          >
            <span data-neoverse-size-motion-label>{{ localize(item, props.locale) }}</span>
          </UiSurface>
        </UiStack>
      </section>

      <section ref="sandboxMotionRoot" class="layout-demo-panel" data-contract-layout-sandbox>
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.sandbox, props.locale) }}</h4>
          <p>{{ localize(copy.sandboxDetail, props.locale) }}</p>
        </header>

        <div class="grid gap-1">
          <div class="layout-demo-width">
            <span class="text-caption text-secondary">{{
              localize(copy.width, props.locale)
            }}</span>
            <output class="layout-demo-index">{{ sandboxWidth }} rem</output>
          </div>
          <UiSlider
            v-model="sandboxWidth"
            :min="18"
            :max="64"
            :step="1"
            :aria-label="localize(copy.width, props.locale)"
          />
        </div>

        <UiStack direction="row" :gap="2" wrap="wrap" align="center">
          <UiSegmentedControl
            v-model="featuredSpan"
            size="sm"
            :aria-label="localize(copy.spanLabel, props.locale)"
            data-contract-layout-span-control
            :options="[
              { value: '1', label: 'span 1' },
              { value: '2', label: 'span 2' },
              { value: 'full', label: 'full' },
            ]"
          />
          <UiSegmentedControl
            v-model="gridAlign"
            size="sm"
            :aria-label="localize(copy.alignLabel, props.locale)"
            :options="[
              { value: 'stretch', label: 'stretch' },
              { value: 'start', label: 'start' },
              { value: 'center', label: 'center' },
            ]"
          />
          <UiSegmentedControl
            v-model="stackJustify"
            size="sm"
            :aria-label="localize(copy.justifyLabel, props.locale)"
            :options="[
              { value: 'start', label: 'start' },
              { value: 'between', label: 'between' },
              { value: 'end', label: 'end' },
            ]"
          />
          <UiSegmentedControl
            v-model="sandboxGap"
            size="sm"
            :aria-label="localize(copy.gapLabel, props.locale)"
            :options="[
              { value: '2', label: 'gap 2' },
              { value: '4', label: 'gap 4' },
              { value: '6', label: 'gap 6' },
            ]"
          />
        </UiStack>

        <UiContainer
          width="full"
          :padded="false"
          query-scope
          class="layout-demo-scope"
          :style="{ inlineSize: `min(100%, ${sandboxWidth}rem)` }"
        >
          <UiStack
            direction="row"
            :justify="stackJustify"
            align="center"
            wrap="wrap"
            :gap="2"
            class="mb-3"
          >
            <UiBadge size="sm" variant="info" data-nv-container-show-from="md">
              {{ localize(copy.wideOnly, props.locale) }}
            </UiBadge>
            <UiBadge size="sm" variant="warning" data-nv-container-hide-from="md">
              {{ localize(copy.compactOnly, props.locale) }}
            </UiBadge>
            <span class="text-caption text-muted">justify="{{ stackJustify }}"</span>
          </UiStack>

          <UiGrid
            responsive-to="container"
            :columns="{ base: 1, md: 3 }"
            :gap="resolvedGap"
            :align="gridAlign"
            flow="row-dense"
            data-contract-layout-span-grid
          >
            <UiGridItem v-for="(item, index) in layoutItems" :key="item.en">
              <UiSurface surface="auto" class="layout-demo-tile">
                <span aria-hidden="true" class="layout-demo-index">0{{ index + 1 }}</span>
                <span>{{ localize(item, props.locale) }}</span>
              </UiSurface>
            </UiGridItem>
            <UiGridItem
              :col-span="{ base: 'full', md: resolvedSpan }"
              data-contract-layout-span-item
            >
              <UiSurface surface="auto" class="grid gap-2 p-3 rounded-card">
                <strong class="text-label-sm font-label text-primary">
                  {{ localize(copy.featuredTitle, props.locale) }}
                </strong>
                <div
                  class="ui-aspect-ratio rounded-control border border-subtle bg-surface-subtle flex items-center justify-center p-2"
                  data-nv-aspect="16/9"
                >
                  <span class="text-caption text-secondary">
                    {{ localize(copy.ratioNote, props.locale) }}
                  </span>
                </div>
              </UiSurface>
            </UiGridItem>
          </UiGrid>
        </UiContainer>
      </section>
    </UiStack>
  </UiContainer>
</template>
