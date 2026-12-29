<script setup lang="ts">
import { UiSegmentedControl } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { frameView } from '../../app/frame-state';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { vRails } from '../../runtime/scrollbars';
import ColorSwatchCell from './ColorSwatchCell.vue';
import { type SemanticColorCategory, semanticColorGroups } from './semantic-colors-data';

type CategoryFilter = 'all' | SemanticColorCategory;

const props = defineProps<LabModuleProps>();
const activeCategory = ref<CategoryFilter>('all');

const filterTabs = [
  { value: 'all' as const, label: localized('All', '全部') },
  { value: 'surface' as const, label: localized('Surface', '表面') },
  { value: 'text' as const, label: localized('Text', '文本') },
  { value: 'border' as const, label: localized('Border', '边框') },
  { value: 'accent' as const, label: localized('Accent & Action', '强调与操作') },
  { value: 'status' as const, label: localized('Status & Focus', '状态与遮罩') },
] as const;

const filterOptions = computed(() =>
  filterTabs.map((tab) => ({
    value: tab.value,
    label: localize(tab.label, props.locale),
  })),
);

const visibleGroups = computed(() =>
  activeCategory.value === 'all'
    ? semanticColorGroups
    : semanticColorGroups.filter((group) => group.category === activeCategory.value),
);

function selectCategory(value: string): void {
  if (
    value === 'all' ||
    value === 'surface' ||
    value === 'text' ||
    value === 'border' ||
    value === 'accent' ||
    value === 'status'
  ) {
    activeCategory.value = value;
  }
}
</script>

<template>
  <div class="semantic-colors">
    <div v-if="!frameView" v-rails:horizontal class="playground-scroll-strip">
      <UiSegmentedControl
        data-semantic-color-filter
        size="sm"
        surface="auto"
        :aria-label="localize(localized('Semantic color category', '语义色彩分类'), props.locale)"
        :model-value="activeCategory"
        :options="filterOptions"
        @update:model-value="selectCategory"
      />
    </div>

    <div class="semantic-colors__roles" data-color-roles>
      <article v-for="group in visibleGroups" :key="group.id" class="semantic-colors__group">
        <header class="semantic-colors__group-head">
          <div class="semantic-colors__group-title">
            <h3 class="text-label-lg font-label text-primary">
              {{ localize(group.label, props.locale) }}
            </h3>
            <span class="semantic-colors__count text-caption text-muted">
              {{ group.items.length }}
            </span>
          </div>
          <p class="text-caption text-secondary">
            {{ localize(group.usage, props.locale) }}
          </p>
        </header>
        <ul class="semantic-colors__list">
          <ColorSwatchCell
            v-for="token in group.items"
            :key="token.variable"
            :label="token.label"
            :usage="token.usage"
            :locale="props.locale"
            :variable="token.variable"
            :class-name="token.className"
          />
        </ul>
      </article>
    </div>
  </div>
</template>

<style scoped>
.semantic-colors {
  display: grid;
  gap: var(--neoverse-space-4);
}

.semantic-colors__roles {
  display: grid;
  gap: var(--neoverse-space-5);
}

.semantic-colors__group {
  display: grid;
  gap: var(--neoverse-space-2);
  content-visibility: auto;
  contain-intrinsic-size: auto 220px;
}

.semantic-colors__group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--neoverse-space-1) var(--neoverse-space-3);
}

.semantic-colors__group-title {
  display: inline-flex;
  align-items: baseline;
  gap: var(--neoverse-space-2);
}

.semantic-colors__count {
  font-variant-numeric: tabular-nums;
}

.semantic-colors__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
  gap: var(--neoverse-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
