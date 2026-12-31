<script setup lang="ts">
import { computed } from 'vue';
import type { Locale } from '../../content/playground-content';
import { recipeComponent } from './recipe-component';

const props = defineProps<{
  id: string;
  locale: Locale;
}>();
const preview = computed(() => recipeComponent(props.id, props.locale));
</script>

<template>
  <component :is="preview" />
</template>
