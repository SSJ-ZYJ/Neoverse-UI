<script setup lang="ts">
import { UiSurface } from '@neoverse-ui/vue';
import { frameView } from '../../app/frame-state';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import ColorSwatchCell from './ColorSwatchCell.vue';
import { semanticColorGroups } from './lab-data';

const props = defineProps<LabModuleProps>();
</script>

<template>
  <section class="semantic-colors" aria-labelledby="colors-alias-title">
    <header class="grid gap-1">
      <h2 id="colors-alias-title" class="text-subtitle font-heading tracking-heading">
        {{ localize(moduleCopy.colors.aliases.label, props.locale) }}
      </h2>
      <p class="text-caption text-secondary">
        {{ localize(moduleCopy.colors.aliases.description, props.locale) }}
      </p>
    </header>

    <div class="semantic-colors__roles" data-color-roles>
      <UiSurface
        v-for="group in semanticColorGroups"
        :key="group.label.en"
        as="article"
        :surface="frameView ? 'subtle' : 'none'"
        class="semantic-colors__group"
      >
        <h3 class="text-label-lg font-label text-primary">
          {{ localize(group.label, props.locale) }}
        </h3>
        <ul class="semantic-colors__list">
          <ColorSwatchCell
            v-for="token in group.items"
            :key="token.variable"
            :label="token.label"
            :locale="props.locale"
            :variable="token.variable"
            :class-name="token.className"
          />
        </ul>
      </UiSurface>
    </div>
  </section>
</template>

<style scoped>
.semantic-colors {
  display: grid;
  gap: var(--neoverse-space-4);
}

.semantic-colors__roles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  align-items: start;
  gap: var(--neoverse-space-3);
}

.semantic-colors__group {
  padding: var(--neoverse-space-3);
  content-visibility: auto;
  contain-intrinsic-size: auto 340px;
}

.semantic-colors__list {
  margin: var(--neoverse-space-1) 0 0;
  padding: 0;
  list-style: none;
}
</style>
