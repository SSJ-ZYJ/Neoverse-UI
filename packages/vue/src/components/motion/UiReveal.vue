<script setup lang="ts">
import {
  attachScrollReveal,
  type ScrollRevealHandle,
  type ScrollRevealState,
} from '@neoverse-ui/motion';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { RevealProps } from '../../types/motion';

const props = withDefaults(defineProps<RevealProps>(), {
  as: 'div',
  variant: 'rise',
  fade: true,
  threshold: 0.15,
  rootMargin: '0px',
  once: true,
  delay: 0,
  disabled: false,
});

const emit = defineEmits<{
  stateChange: [state: ScrollRevealState];
}>();

const element = ref<HTMLElement | null>(null);
let handle: ScrollRevealHandle | undefined;

function mountReveal(): void {
  handle?.dispose();
  handle = undefined;
  if (!element.value) return;
  handle = attachScrollReveal(element.value, {
    variant: props.variant,
    fade: props.fade,
    distance: props.distance,
    threshold: props.threshold,
    rootMargin: props.rootMargin,
    once: props.once,
    delay: props.delay,
    disabled: props.disabled,
    onStateChange: (state) => emit('stateChange', state),
  });
}

onMounted(mountReveal);

watch(
  () => [
    props.variant,
    props.fade,
    props.distance,
    props.threshold,
    props.rootMargin,
    props.once,
    props.delay,
    props.disabled,
  ],
  mountReveal,
);

onBeforeUnmount(() => {
  handle?.dispose();
  handle = undefined;
});

defineExpose({
  reveal: () => handle?.reveal(),
  reset: () => handle?.reset(),
});
</script>

<template>
  <component :is="props.as" ref="element">
    <slot />
  </component>
</template>
