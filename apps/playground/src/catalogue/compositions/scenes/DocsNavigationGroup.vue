<script setup lang="ts">
import { attachSelectionPlate } from '@neoverse-ui/motion';
import { UiBadge, UiNavigationItem } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition;
const activeId = ref('foundations');
const navRef = ref<HTMLElement | null>(null);
const selectionRef = ref<HTMLElement | null>(null);
let disposeSelection: (() => void) | undefined;
const navigationItems = computed(() => [
  {
    id: 'foundations',
    label: localize(copy.scenes.docsNavigationGroup.links.foundations, props.locale),
  },
  {
    id: 'tokens',
    label: localize(copy.scenes.docsNavigationGroup.links.tokens, props.locale),
  },
  {
    id: 'materials',
    label: localize(copy.scenes.docsNavigationGroup.links.materials, props.locale),
  },
  {
    id: 'controls',
    label: localize(copy.scenes.docsNavigationGroup.links.controls, props.locale),
  },
]);

onMounted(() => {
  if (navRef.value && selectionRef.value) {
    disposeSelection = attachSelectionPlate(
      navRef.value,
      selectionRef.value,
      '.ui-navigation-item--active',
    );
  }
});

onBeforeUnmount(() => disposeSelection?.());
</script>

<template>
  <nav
    ref="navRef"
    class="ui-navigation-selection-track grid min-w-0 gap-3 p-3"
    style="--neoverse-navigation-selection-radius: var(--neoverse-radius-control)"
    data-composition-surface
    data-composition-measure="narrow"
    :aria-label="localize(copy.scenes.docsNavigationGroup.navigationLabel, props.locale)"
  >
    <span
      ref="selectionRef"
      class="ui-navigation-selection ui-navigation-selection--flat"
      aria-hidden="true"
      data-ready="false"
    />
    <div class="flex items-center justify-between gap-2">
      <h4 class="text-label font-label text-primary">
        {{ localize(copy.scenes.docsNavigationGroup.group, props.locale) }}
      </h4>
      <UiBadge>{{ localize(copy.scenes.docsNavigationGroup.count, props.locale) }}</UiBadge>
    </div>

    <ul class="grid gap-1">
      <li v-for="item in navigationItems" :key="item.id">
        <UiNavigationItem
          href="#composition"
          @click.prevent="activeId = item.id"
          :label="item.label"
          size="lg"
          stretch
          indicator-placement="start"
          :active="item.id === activeId"
          :class="[
            'h-auto min-h-0 w-full justify-start rounded-control px-3 py-2 text-caption',
            item.id === activeId
              ? 'bg-accent-soft font-semibold text-accent-primary'
              : 'text-secondary hover:bg-accent-soft hover:text-primary',
          ]"
        />
      </li>
    </ul>
  </nav>
</template>
