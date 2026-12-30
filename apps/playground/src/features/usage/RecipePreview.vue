<script setup lang="ts">
import { computed } from 'vue';
import type { adapterPackageNames, Locale } from '../../content/playground-content';
import { recipeComponent } from './recipe-component';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  id: string;
  locale: Locale;
  adapter: keyof typeof adapterPackageNames;
}>();
const preview = computed(() => recipeComponent(props.id, props.locale, props.adapter));
</script>

<template>
  <KeepAlive :key="locale">
    <component :is="preview" v-bind="adapter === 'vue' ? $attrs : undefined" />
  </KeepAlive>
</template>
