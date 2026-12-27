<script setup lang="ts">
import { UiNavigationItem, UiSidebar } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import { chapters } from '../chapters';
import DocsContentSurface from './DocsContentSurface.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition.scenes.docsNavigationGroup;
const active = ref(0);
const collapsed = ref(false);
</script>

<template>
  <div class="flex min-w-0 flex-wrap items-start gap-5">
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
        <h3 class="ui-sidebar__label truncate text-label font-label text-primary">
          {{ localize(copy.group, props.locale) }}
        </h3>
      </template>
      <UiNavigationItem
        v-for="(item, index) in chapters"
        :key="item.href"
        as="button"
        :label="localize(item.label, props.locale)"
        :title="localize(item.label, props.locale)"
        :active="index === active"
        :compact="collapsed"
        indicator-placement="start"
        @click="active = index"
      >
        <template #icon><LabIcon :name="item.icon" /></template>
      </UiNavigationItem>
    </UiSidebar>
    <DocsContentSurface
      v-model="active"
      :locale="props.locale"
      embedded
      class="min-w-0 grow basis-72"
    />
  </div>
</template>
