<script setup lang="ts">
import { type PropType, useId } from 'vue';
import type { EmptyStateProps } from '../../types/display';
import UiSurface from '../surfaces/UiSurface.vue';

defineProps({
  title: { type: String, required: true },
  description: String,
  variant: {
    type: String as PropType<NonNullable<EmptyStateProps['variant']>>,
    default: 'default',
  },
});
const titleId = `${useId()}-empty-state-title`;
const descriptionId = `${useId()}-empty-state-description`;
</script>

<template>
  <UiSurface
    as="section"
    class="ui-empty-state"
    :surface="variant === 'default' ? 'auto' : variant === 'subtle' ? 'subtle' : 'none'"
    :data-empty-state-variant="variant"
    data-neoverse-size-motion
    :aria-labelledby="titleId"
    :aria-describedby="description ? descriptionId : undefined"
  >
    <div
      v-if="$slots.icon"
      class="ui-empty-state__icon"
      aria-hidden="true"
      data-neoverse-size-motion
      data-neoverse-content-reveal
    >
      <slot name="icon" />
    </div>
    <div class="ui-empty-state__content" data-neoverse-content-reveal>
      <h3 :id="titleId" class="ui-empty-state__title">{{ title }}</h3>
      <p v-if="description" :id="descriptionId" class="ui-empty-state__description">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.action" class="ui-empty-state__action" data-neoverse-content-reveal>
      <slot name="action" />
    </div>
  </UiSurface>
</template>
