<script setup lang="ts">
import { ref } from 'vue';
import UiScrollbar from '../surfaces/UiScrollbar.vue';

defineProps<{ viewportClass: string }>();
const viewport = ref<HTMLElement | null>(null);
</script>

<template>
  <div class="ui-terminal-scroll-row">
    <div ref="viewport" :class="viewportClass"><slot /></div>
    <UiScrollbar :target="viewport" orientation="horizontal" />
  </div>
</template>
