<script setup lang="ts">
import type { StatCardProps } from '../../types';
import UiSurface from '../surfaces/UiSurface.vue';

const props = withDefaults(defineProps<StatCardProps>(), {
  surface: 'auto',
});
</script>

<template>
  <UiSurface :surface="props.surface" class="ui-stat-card" data-neoverse-size-motion>
    <dl class="ui-stat-card__metric" data-neoverse-size-motion-label="flow">
      <dt class="ui-stat-card__label">
        <slot name="label">{{ props.label }}</slot>
      </dt>
      <dd class="ui-stat-card__value">
        <slot name="value">{{ props.value }}</slot>
        <span v-if="props.unit" class="ui-stat-card__unit">{{ props.unit }}</span>
      </dd>
    </dl>
    <p
      v-if="props.trend || $slots.trend"
      class="ui-stat-card__trend"
      data-neoverse-size-motion-label="flow"
    >
      <span><slot name="trend">{{ props.trend }}</slot></span>
    </p>
    <p
      v-if="props.footnote || $slots.footnote"
      class="ui-stat-card__footnote"
      data-neoverse-size-motion-label="flow"
    >
      <span><slot name="footnote">{{ props.footnote }}</slot></span>
    </p>
  </UiSurface>
</template>
