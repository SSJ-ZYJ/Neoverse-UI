<script setup lang="ts">
import { applyMotionStagger, type MotionStaggerHandle } from '@neoverse-ui/motion';
import { onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import type { StaggerProps } from '../../types/motion';

const props = withDefaults(defineProps<StaggerProps>(), {
  as: 'div',
  variant: 'rise',
  step: 40,
  max: 12,
  delay: 0,
  fade: true,
  trigger: 'mount',
  once: true,
  threshold: 0.15,
  rootMargin: '0px',
  disabled: false,
});

const container = ref<HTMLElement | null>(null);
let handle: MotionStaggerHandle | undefined;

function mountStagger(): void {
  handle?.dispose();
  handle = undefined;
  if (!container.value) return;
  handle = applyMotionStagger(container.value, {
    variant: props.variant,
    step: props.step,
    max: props.max,
    delay: props.delay,
    fade: props.fade,
    distance: props.distance,
    trigger: props.trigger,
    once: props.once,
    threshold: props.threshold,
    rootMargin: props.rootMargin,
    disabled: props.disabled,
  });
}

onMounted(mountStagger);
onUpdated(() => handle?.refresh());

watch(
  () => [
    props.variant,
    props.step,
    props.max,
    props.delay,
    props.fade,
    props.distance,
    props.trigger,
    props.once,
    props.threshold,
    props.rootMargin,
    props.disabled,
  ],
  mountStagger,
);

onBeforeUnmount(() => {
  handle?.dispose();
  handle = undefined;
});

defineExpose({
  refresh: () => handle?.refresh(),
  replay: () => handle?.replay(),
});
</script>

<template>
  <component :is="props.as" ref="container">
    <slot />
  </component>
</template>
