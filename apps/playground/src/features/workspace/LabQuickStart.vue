<script setup lang="ts">
import { Icon } from '@iconify/vue/offline';
import react from '@iconify-icons/logos/react';
import vue from '@iconify-icons/logos/vue';
import { UiCodeBlock } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { type Locale, localized } from '../../content/playground-content';
import type { Adapter } from '../usage/example-route';
import HighlightedSource from '../usage/HighlightedSource.vue';
import { type Usage, usageSource } from '../usage/usage';

const props = defineProps<{
  locale: Locale;
  example: Usage;
  initialAdapter?: Adapter;
}>();
const reactFirst = props.initialAdapter === 'react';
const emit = defineEmits<{ framework: [value: Adapter] }>();
const framework = localized('Framework', '选择框架');
const copy = localized('Copy code', '复制代码');
const copied = localized('Copied', '已复制');
const sources = computed(() => {
  const vueFile = { language: 'vue', label: 'App.vue', code: usageSource(props.example, 'vue') };
  const reactFile = {
    language: 'tsx',
    label: 'App.tsx',
    code: usageSource(props.example, 'react'),
  };
  return reactFirst ? [reactFile, vueFile] : [vueFile, reactFile];
});
</script>

<template>
  <UiCodeBlock
    :variants="sources"
    :language-label="framework[locale]"
    :copy-label="copy[locale]"
    :copied-label="copied[locale]"
    wrap
  >
    <template #language-icon="{ language: id }">
      <Icon :icon="id === 'tsx' ? react : vue" />
    </template>
    <template #variant="{ code, language: id }">
      <HighlightedSource
        :code="code"
        :language="id"
        @language-change="emit('framework', $event === 'tsx' ? 'react' : 'vue')"
      />
    </template>
  </UiCodeBlock>
</template>
