<script setup lang="ts">
import { UiButton, UiContainer, UiGrid, UiStack, UiSurface } from '@neoverse-ui/vue';
import { type Locale, localize, localized } from '../../content/locale';
import {
  layoutColumns,
  layoutDirection,
  layoutItems,
  layoutSpacing,
} from '../../fixtures/layout-primitives';
import './layout-demo.css';

const props = defineProps<{ locale: Locale }>();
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
            {{ localize(item, props.locale) }}
          </UiSurface>
        </UiStack>
      </section>
    </UiStack>
  </UiContainer>
</template>
