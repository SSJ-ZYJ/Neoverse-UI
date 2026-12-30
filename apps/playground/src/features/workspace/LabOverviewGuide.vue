<script setup lang="ts">
import { Icon } from '@iconify/vue/offline';
import bun from '@iconify-icons/logos/bun';
import npm from '@iconify-icons/logos/npm-icon';
import pnpm from '@iconify-icons/logos/pnpm';
import react from '@iconify-icons/logos/react';
import vue from '@iconify-icons/logos/vue';
import yarn from '@iconify-icons/logos/yarn';
import { UiAction, UiCodeBlock, UiSegmentedControl, UiSurface } from '@neoverse-ui/vue';
import { computed, h, ref } from 'vue';
import {
  adapterPackageNames,
  appCopy,
  type Locale,
  localized,
} from '../../content/playground-content';
import LabComponentWall from './LabComponentWall.vue';
import LabIcon from './LabIcon.vue';

defineProps<{ locale: Locale }>();
const browse = localized('Browse components', '浏览组件');
const install = localized('Install Neoverse', '安装 Neoverse');
const framework = localized('Framework', '选择框架');
const manager = localized('Package manager', '包管理器');
const copy = localized('Copy install command', '复制安装命令');
const copied = localized('Copied', '已复制');
const adapters = [
  { value: 'vue', label: 'Vue 3.5+', icon: () => h(Icon, { icon: vue }) },
  { value: 'react', label: 'React 19', icon: () => h(Icon, { icon: react }) },
];
const selected = ref('vue');
const adapter = computed(() => (selected.value === 'vue' ? 'vue' : 'react'));
const managers = { npm, pnpm, yarn, bun };
function isManager(name: string): name is keyof typeof managers {
  return Object.hasOwn(managers, name);
}
const commandRoles = ['function', 'keyword', 'string'];
const commands = computed(() =>
  Object.keys(managers).map((name) => ({
    language: name,
    code: `${name} ${name === 'npm' ? 'install' : 'add'} ${adapterPackageNames[adapter.value]}`,
  })),
);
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
          <UiCodeBlock
            class="library-console__install"
            data-neoverse-glass-nesting="inherit"
            :variants="commands"
            :language-label="manager[locale]"
            :copy-label="copy[locale]"
            :copied-label="copied[locale]"
            wrap
          >
            <template #language-icon="{ language }">
              <Icon v-if="isManager(language)" :icon="managers[language]" />
            </template>
            <template #variant="{ code }">
              <span class="line"
                ><span
                  v-for="(word, index) in code.split(' ')"
                  :key="index"
                  :data-token="commandRoles[index]"
                  >{{ index ? ' ' : '' }}{{ word }}</span
                ></span
              >
            </template>
          </UiCodeBlock>
        </UiSurface>
      </section>
    </div>
    <LabComponentWall :locale="locale" />
  </div>
</template>
