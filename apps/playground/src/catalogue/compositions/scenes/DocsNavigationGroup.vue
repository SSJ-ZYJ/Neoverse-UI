<script setup lang="ts">
import { UiBadge, UiNavigationItem, UiSidebar, UiStack } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition.scenes.docsNavigationGroup;
const activeId = ref('foundations');
const collapsed = ref(false);
const navigationItems = computed(
  () =>
    [
      {
        id: 'foundations',
        icon: 'article',
        label: localize(copy.links.foundations, props.locale),
      },
      {
        id: 'tokens',
        icon: 'spark',
        label: localize(copy.links.tokens, props.locale),
      },
      {
        id: 'materials',
        icon: 'material',
        label: localize(copy.links.materials, props.locale),
      },
      {
        id: 'controls',
        icon: 'sliders',
        label: localize(copy.links.controls, props.locale),
      },
    ] as const,
);
</script>

<template>
  <UiSidebar
    v-model:collapsed="collapsed"
    :aria-label="localize(copy.navigationLabel, props.locale)"
    :expand-label="localize(copy.expand, props.locale)"
    :collapse-label="localize(copy.collapse, props.locale)"
    class="h-auto"
    data-composition-surface
    data-composition-measure="narrow"
  >
    <template #header>
      <UiStack direction="row" :gap="2" class="flex-wrap items-center">
        <h4 class="ui-sidebar__label truncate text-label font-label text-primary">
          {{ localize(copy.group, props.locale) }}
        </h4>
        <span class="ui-sidebar__label">
          <UiBadge size="sm">{{ localize(copy.count, props.locale) }}</UiBadge>
        </span>
      </UiStack>
    </template>
    <UiNavigationItem
      v-for="item in navigationItems"
      :key="item.id"
      href="#composition"
      :label="item.label"
      :title="item.label"
      :active="item.id === activeId"
      :compact="collapsed"
      indicator-placement="start"
      @click.prevent="activeId = item.id"
    >
      <template #icon><LabIcon :name="item.icon" /></template>
    </UiNavigationItem>
  </UiSidebar>
</template>
