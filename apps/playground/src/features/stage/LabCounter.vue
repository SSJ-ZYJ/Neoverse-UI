<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <output
    class="rounded-pill bg-surface-subtle px-2.5 py-1 text-caption text-secondary tabular-nums shadow-raised"
    >{{
      text
    }}</output
  >
</template>
