<script setup lang="ts">
import { localize } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { proseSyntax } from './prose-copy';

const props = defineProps<LabModuleProps & { example: keyof typeof proseSyntax }>();
</script>

<template>
  <div class="mt-5 mb-2 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1" data-prose-syntax>
    <span class="text-label-sm text-secondary">{{
      localize(proseSyntax[props.example].name, props.locale)
    }}</span>
    <samp class="min-w-0 whitespace-pre-wrap font-code text-caption text-secondary">{{
      proseSyntax[props.example].source
    }}</samp>
  </div>
</template>
