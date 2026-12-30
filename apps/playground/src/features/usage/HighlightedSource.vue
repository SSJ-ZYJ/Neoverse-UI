<script setup lang="ts">
import { computed, watch } from 'vue';
import { syntaxLines } from './syntax';

const props = defineProps<{ code: string; language: string; highlightLine?: number }>();
const emit = defineEmits<{ languageChange: [language: string] }>();
watch(
  () => props.language,
  (language) => emit('languageChange', language),
);
const lines = computed(() => syntaxLines(props.code, props.language));
</script>

<template>
  <span
    v-for="{ number, parts } in lines"
    :key="number"
    class="line"
    :class="{ highlighted: highlightLine === number }"
    ><span v-for="part in parts" :key="part.column" :data-token="part.role">{{ part.text }}</span
    ><template v-if="!parts.length">{{ '\u00a0' }}</template></span
  >
</template>
