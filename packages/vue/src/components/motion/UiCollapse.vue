<script setup lang="ts">
import { animateDisclosure, type DisclosureAnimation } from '@neoverse-ui/motion';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CollapseProps } from '../../types/motion';

const props = withDefaults(defineProps<CollapseProps>(), {
  animate: true,
  as: 'div',
});

const region = ref<HTMLElement | null>(null);
const mounted = ref(false);
let active: DisclosureAnimation | undefined;

onMounted(() => {
  mounted.value = true;
  void nextTick().then(() => {
    if (region.value) {
      active = animateDisclosure(region.value, props.open, { animate: false });
    }
  });
});

watch(
  () => props.open,
  (open) => {
    if (!region.value) return;
    active = animateDisclosure(region.value, open, { animate: props.animate });
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  active?.cancel();
  active = undefined;
});
</script>

<template>
  <component
    :is="props.as"
    ref="region"
    :hidden="!mounted && !props.open ? true : undefined"
    :inert="!mounted && !props.open ? true : undefined"
    :aria-hidden="!mounted && !props.open ? 'true' : undefined"
  >
    <slot />
  </component>
</template>
