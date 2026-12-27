<script setup lang="ts">
import { resolveDistribution } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { DistributionProps } from '../../types/distribution';
import UiProgress from './UiProgress.vue';

const props = withDefaults(defineProps<DistributionProps>(), { variant: 'ring' });
const distribution = computed(() => resolveDistribution(props.items, props.variant));
</script>

<template>
  <dl
    class="ui-distribution"
    :class="`ui-distribution--${props.variant}`"
    :aria-label="props.label"
    data-neoverse-size-motion
  >
    <div
      v-if="props.variant === 'ring'"
      class="ui-distribution__total"
      :style="{
        '--ui-distribution-rows': props.items.length || 1,
        '--ui-distribution-digits': String(distribution.total).length,
      }"
    >
      <dt data-neoverse-size-motion-label="flow">{{ props.label }}</dt>
      <dd>
        {{ distribution.total }}
        <svg
          class="ui-distribution__ring"
          viewBox="0 0 100 100"
          fill="none"
          stroke-width="10"
          aria-hidden="true"
        >
          <circle
            v-if="!distribution.total"
            class="ui-distribution__track"
            cx="50"
            cy="50"
            r="45"
          />
          <template v-else>
            <template v-for="entry in distribution.entries" :key="entry.id">
              <circle
                v-if="entry.value > 0"
                class="ui-distribution__segment"
                :data-tone="entry.tone"
                cx="50"
                cy="50"
                r="45"
                :pathLength="distribution.total"
                :stroke-dasharray="`${entry.value} ${distribution.total}`"
                :stroke-dashoffset="-entry.offset"
              />
            </template>
          </template>
        </svg>
      </dd>
    </div>
    <div
      v-for="entry in distribution.entries"
      :key="entry.id"
      class="ui-distribution__item"
      :data-tone="entry.tone"
    >
      <dt data-neoverse-size-motion-label="flow">{{ entry.label }}</dt>
      <dd>
        <UiProgress
          v-if="props.variant === 'bars'"
          class="ui-distribution__bar"
          aria-hidden="true"
          size="lg"
          :value="entry.value"
          :max="distribution.maximum"
        />
        {{ entry.value }}
      </dd>
    </div>
  </dl>
</template>
