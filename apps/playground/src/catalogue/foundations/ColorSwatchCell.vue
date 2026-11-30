<script setup lang="ts">
import type { Locale, LocalizedText } from '../../content/playground-content';
import { localize } from '../../content/playground-content';

interface ColorSwatchCellProps {
  label: LocalizedText;
  usage?: LocalizedText;
  locale: Locale;
  variable: string;
  className: string;
}

const props = defineProps<ColorSwatchCellProps>();
</script>

<template>
  <li data-color-swatch-cell class="color-role">
    <span class="color-role__sample" aria-hidden="true">
      <span :style="{ backgroundColor: `var(${props.variable})` }" />
    </span>
    <div class="color-role__details">
      <div class="color-role__title-row">
        <span data-color-swatch-label class="text-label-sm font-label text-primary">
          {{ localize(props.label, props.locale) }}
        </span>
        <span v-if="props.usage" class="color-role__usage text-caption text-secondary">
          {{ localize(props.usage, props.locale) }}
        </span>
      </div>
      <div class="color-role__tokens">
        <code data-color-swatch-variable class="text-code text-secondary">{{
          props.variable
        }}</code>
        <code data-color-swatch-class class="text-code text-muted">{{ props.className }}</code>
      </div>
    </div>
  </li>
</template>

<style scoped>
.color-role {
  display: grid;
  grid-template-columns: var(--neoverse-space-8) minmax(0, 1fr);
  gap: var(--neoverse-space-2) var(--neoverse-space-3);
  align-items: center;
  padding: var(--neoverse-space-2);
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  border-radius: var(--neoverse-radius-control);
  background: var(--neoverse-color-surface-subtle);
  contain: layout style;
}

.color-role__sample {
  display: grid;
  inline-size: var(--neoverse-space-8);
  block-size: var(--neoverse-space-8);
  overflow: hidden;
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-default);
  border-radius: var(--neoverse-radius-control-compact);
  background-color: var(--neoverse-color-surface-canvas);
  contain: strict;
}

.color-role__details {
  display: grid;
  min-inline-size: 0;
  gap: 0.1875rem;
}

.color-role__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.125rem var(--neoverse-space-2);
}

.color-role__usage {
  font-size: var(--neoverse-font-size-2xs);
}

.color-role__tokens {
  display: flex;
  flex-wrap: wrap;
  gap: 0.125rem var(--neoverse-space-2);
  overflow-wrap: anywhere;
}

.color-role__tokens > code {
  font-size: 0.75rem;
}
</style>
