<script setup lang="ts">
import {
  observePresenceExit,
  presenceAppearClassName,
  presenceVanishClassName,
} from '@neoverse-ui/motion';
import { computed, ref, watch, watchPostEffect } from 'vue';
import type { PresenceProps } from '../../types';
import { presence } from './presence';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PresenceProps>(), { variant: 'fade', as: 'div' });

const mounted = ref(props.show);
const leaving = computed(() => !props.show && mounted.value);
const element = ref<HTMLElement | null>(null);

watch(
  () => props.show,
  (show) => {
    if (show) mounted.value = true;
  },
);

watchPostEffect((onCleanup) => {
  if (!leaving.value) return;
  const dispose = observePresenceExit(
    element.value,
    () => {
      mounted.value = false;
    },
    { failsafeMs: props.failsafeMs },
  );
  if (dispose !== undefined) onCleanup(dispose);
});

const presenceAttrs = computed(() => presence(props.variant, props.origin, props));
const classes = computed(() => [
  presenceAppearClassName,
  leaving.value ? presenceVanishClassName : '',
]);
</script>

<template>
  <component
    :is="props.as"
    v-if="mounted"
    ref="element"
    v-bind="{ ...presenceAttrs, ...$attrs }"
    :class="classes"
  >
    <slot />
  </component>
</template>
