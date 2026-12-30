<script setup lang="ts">
import { Icon } from '@iconify/vue/offline';
import react from '@iconify-icons/logos/react';
import vue from '@iconify-icons/logos/vue';
import { UiAction, UiSegmentedControl, UiSurface } from '@neoverse-ui/vue';
import { computed, h, ref } from 'vue';
import {
  adapterPackageNames,
  appCopy,
  type Locale,
  localized,
} from '../../content/playground-content';
import LabComponentWall from './LabComponentWall.vue';
import LabIcon from './LabIcon.vue';
import LabInstallCommand from './LabInstallCommand.vue';

defineProps<{ locale: Locale }>();
const browse = localized('Browse components', '浏览组件');
const install = localized('Install Neoverse', '安装 Neoverse');
const framework = localized('Framework', '选择框架');
const adapters = [
  { value: 'vue', label: 'Vue 3.5+', icon: () => h(Icon, { icon: vue }) },
  { value: 'react', label: 'React 19', icon: () => h(Icon, { icon: react }) },
];
const selected = ref('vue');
const adapter = computed(() => (selected.value === 'vue' ? 'vue' : 'react'));
</script>

<template>
  <div class="playground-guide bg-surface-canvas" data-neoverse-material="glass">
    <div class="library-hero">
      <div class="library-intro">
        <h1>Neoverse <span>UI</span></h1>
        <p class="text-secondary">{{ appCopy.overview.description[locale] }}</p>
        <UiAction href="#/components" size="lg">
          {{ browse[locale] }}
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiAction>
      </div>
      <section class="library-console" :aria-label="appCopy.overview.start[locale]">
        <UiSurface
          surface="auto"
          class="library-console__plate rounded-panel"
          data-neoverse-surface-hover="static"
        >
          <header class="library-console__heading">
            <h2>
              <LabIcon name="package" />
              {{ install[locale] }}
            </h2>
            <UiSegmentedControl
              v-model="selected"
              size="sm"
              surface="none"
              variant="icon-label"
              shape="rounded"
              :options="adapters"
              :aria-label="framework[locale]"
            />
          </header>
          <UiSurface
            :as="LabInstallCommand"
            class="library-console__install"
            glass-nesting="inherit"
            :locale="locale"
            :package-name="adapterPackageNames[adapter]"
          />
        </UiSurface>
      </section>
    </div>
    <LabComponentWall :locale="locale" />
  </div>
</template>
