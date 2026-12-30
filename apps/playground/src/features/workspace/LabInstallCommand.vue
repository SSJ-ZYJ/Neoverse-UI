<script setup lang="ts">
import { Icon } from '@iconify/vue/offline';
import bun from '@iconify-icons/logos/bun';
import npm from '@iconify-icons/logos/npm-icon';
import pnpm from '@iconify-icons/logos/pnpm';
import yarn from '@iconify-icons/logos/yarn';
import { UiCodeBlock } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { type Locale, localized } from '../../content/playground-content';

const props = defineProps<{ locale: Locale; packageName: string }>();
const manager = localized('Package manager', '包管理器');
const copy = localized('Copy install command', '复制安装命令');
const copied = localized('Copied', '已复制');
const managers = { npm, pnpm, yarn, bun };
function isManager(name: string): name is keyof typeof managers {
  return Object.hasOwn(managers, name);
}
const commandRoles = ['function', 'keyword', 'string'];
const commands = computed(() =>
  Object.keys(managers).map((name) => ({
    language: name,
    code: `${name} ${name === 'npm' ? 'install' : 'add'} ${props.packageName}`,
  })),
);
</script>

<template>
  <UiCodeBlock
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
</template>
