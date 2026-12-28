<script setup lang="ts">
import { UiContainer, UiGrid, UiSlider, UiStack, UiSurface } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { type Locale, localize, localized } from '../../content/locale';
import {
  layoutDirection,
  layoutItems,
  queryColumns,
  unrelatedQueryScope,
} from '../../fixtures/layout-primitives';
import './layout-demo.css';

const props = defineProps<{ locale: Locale }>();
const width = ref(60);
const copy = {
  width: localized('Target container width', '目标容器宽度'),
  thresholds: localized(
    'Under 40rem: 1 column · 40rem and up: 2 · 56rem and up: 3',
    '小于 40rem：1 列；达到 40rem：2 列；达到 56rem：3 列。',
  ),
  limit: localized(
    'The preview caps the target at the available space.',
    '示例不会超过当前预览区的可用宽度。',
  ),
  adjustable: localized('Adjustable container', '可调宽容器'),
  adjustableDetail: localized('Follows the target width above.', '跟随上方滑块设置的目标宽度。'),
  reference: localized('Fixed narrow container', '固定窄容器'),
  referenceDetail: localized(
    'Up to 19rem wide. Unaffected by the slider.',
    '最宽 19rem，不跟随滑块变化。',
  ),
  grid: localized('Grid columns', 'Grid 列数'),
  stack: localized('Stack direction', 'Stack 方向'),
  details: localized('More scope examples', '查看作用域边界示例'),
  nested: localized('Nested named scope', '嵌套的同名作用域'),
  unrelated: localized('Different name: uses the outer scope', '名称不同：沿用外层作用域'),
  unscoped: localized('No named scope: stays at the base value', '没有作用域：保持基础样式'),
};
</script>

<template>
  <section class="layout-demo-panel" data-contract-layout-query>
    <header class="layout-demo-heading">
      <div class="layout-demo-width">
        <h4>{{ localize(copy.width, props.locale) }}</h4>
        <output class="layout-demo-index">{{ width }} rem</output>
      </div>
      <UiSlider
        v-model="width"
        :min="18"
        :max="60"
        :step="1"
        :aria-label="localize(copy.width, props.locale)"
      />
      <p>{{ localize(copy.thresholds, props.locale) }}</p>
      <p>{{ localize(copy.limit, props.locale) }}</p>
    </header>

    <div class="layout-demo-comparison">
      <div class="layout-demo-case">
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.adjustable, props.locale) }}</h4>
          <p>{{ localize(copy.adjustableDetail, props.locale) }}</p>
        </header>
        <UiContainer
          class="layout-demo-scope"
          data-query-scope="wide"
          width="full"
          :padded="false"
          :style="{ inlineSize: `min(100%, ${width}rem)` }"
          query-scope
        >
          <p class="layout-demo-label">{{ localize(copy.grid, props.locale) }}</p>
          <UiGrid
            responsive-to="container"
            :columns="queryColumns"
            :gap="{ base: 2, md: 3 }"
            data-query-grid
          >
            <UiSurface
              surface="auto"
              v-for="item in layoutItems"
              :key="item.en"
              class="layout-demo-tile"
              >{{
                localize(item, props.locale)
              }}</UiSurface
            >
          </UiGrid>
          <p class="layout-demo-label">{{ localize(copy.stack, props.locale) }}</p>
          <UiStack responsive-to="container" :direction="layoutDirection" :gap="2" data-query-stack>
            <UiSurface
              surface="auto"
              v-for="item in layoutItems.slice(0, 2)"
              :key="item.en"
              class="layout-demo-chip"
            >
              <span class="block" data-neoverse-size-motion-label>{{
                localize(item, props.locale)
              }}</span>
            </UiSurface>
          </UiStack>

          <details class="layout-demo-more" data-query-details>
            <summary>{{ localize(copy.details, props.locale) }}</summary>
            <UiContainer
              class="layout-demo-scope"
              width="full"
              :padded="false"
              query-scope
              :style="{ inlineSize: 'min(100%, 19rem)' }"
              data-query-scope="nested"
            >
              <p class="layout-demo-label">{{ localize(copy.nested, props.locale) }}</p>
              <UiGrid responsive-to="container" :columns="queryColumns" :gap="2" data-query-grid>
                <UiSurface
                  surface="auto"
                  v-for="item in layoutItems"
                  :key="item.en"
                  class="layout-demo-tile"
                  >{{
                    localize(item, props.locale)
                  }}</UiSurface
                >
              </UiGrid>
            </UiContainer>
            <div class="layout-demo-scope" :style="unrelatedQueryScope">
              <p class="layout-demo-label">{{ localize(copy.unrelated, props.locale) }}</p>
              <div data-query-unrelated>
                <UiGrid responsive-to="container" :columns="queryColumns" :gap="2">
                  <UiSurface
                    surface="auto"
                    v-for="(_, index) in layoutItems"
                    :key="index"
                    class="layout-demo-tile"
                    >{{
                      index + 1
                    }}</UiSurface
                  >
                </UiGrid>
              </div>
            </div>
          </details>
        </UiContainer>
      </div>

      <div class="layout-demo-case" data-layout-demo-tone="neutral">
        <header class="layout-demo-heading">
          <h4>{{ localize(copy.reference, props.locale) }}</h4>
          <p>{{ localize(copy.referenceDetail, props.locale) }}</p>
        </header>
        <UiContainer
          class="layout-demo-scope"
          data-query-scope="narrow"
          width="full"
          :padded="false"
          :style="{ inlineSize: 'min(100%, 19rem)' }"
          query-scope
        >
          <p class="layout-demo-label">{{ localize(copy.grid, props.locale) }}</p>
          <UiGrid
            responsive-to="container"
            :columns="queryColumns"
            :gap="{ base: 2, md: 3 }"
            data-query-grid
          >
            <UiSurface
              surface="auto"
              v-for="item in layoutItems"
              :key="item.en"
              class="layout-demo-tile"
              >{{
                localize(item, props.locale)
              }}</UiSurface
            >
          </UiGrid>
          <p class="layout-demo-label">{{ localize(copy.stack, props.locale) }}</p>
          <UiStack responsive-to="container" :direction="layoutDirection" :gap="2" data-query-stack>
            <UiSurface
              surface="auto"
              v-for="item in layoutItems.slice(0, 2)"
              :key="item.en"
              class="layout-demo-chip"
            >
              <span class="block" data-neoverse-size-motion-label>{{
                localize(item, props.locale)
              }}</span>
            </UiSurface>
          </UiStack>
        </UiContainer>
      </div>
    </div>
    <details class="layout-demo-more" data-query-fallback>
      <summary>{{ localize(copy.unscoped, props.locale) }}</summary>
      <UiGrid responsive-to="container" :columns="queryColumns" :gap="2" data-query-unscoped>
        <UiSurface
          surface="auto"
          v-for="item in layoutItems"
          :key="item.en"
          class="layout-demo-tile"
          >{{
            localize(item, props.locale)
          }}</UiSurface
        >
      </UiGrid>
    </details>
  </section>
</template>
