<script setup lang="ts">
import type { LabModuleProps } from '../../features/catalogue/types';
import ColorPalettesExample from './ColorPalettesExample.vue';
import SemanticColorsExample from './SemanticColorsExample.vue';

const props = defineProps<LabModuleProps>();
</script>

<template>
  <div class="grid gap-grid">
    <ColorPalettesExample id="foundation-colors" class="scroll-mt-24" :locale="props.locale" />
    <SemanticColorsExample
      id="foundation-semantic-colors"
      class="scroll-mt-24"
      :locale="props.locale"
    />
  </div>
</template>
