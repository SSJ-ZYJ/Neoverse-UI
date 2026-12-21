<script setup lang="ts">
import { animateDisclosure, type DisclosureAnimation } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import { onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps<{ expanded: boolean }>();
const group = ref<HTMLDivElement | null>(null);
const retained = ref(props.expanded);
let active: DisclosureAnimation | undefined;

watch(
  () => props.expanded,
  (expanded) => {
    const element = group.value;
    if (!element) return;
    if (!expanded && element.contains(element.ownerDocument.activeElement)) {
      focusElement(element.parentElement);
    }

    const run = animateDisclosure(element, expanded);
    active = run;
    if (expanded) retained.value = true;
    void run.finished.then(() => {
      if (active !== run) return;
      active = undefined;
      if (element.hidden) retained.value = false;
    });
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  active?.cancel();
  active = undefined;
});
</script>

<template>
  <!-- Mount new branches hidden so disclosure measures from zero; retain reversing branches. -->
  <!-- biome-ignore lint/a11y/useSemanticElements: WAI-ARIA TreeView nested branches use role="group", not form <fieldset>. -->
  <div
    v-if="props.expanded || retained"
    ref="group"
    class="ui-tree__group"
    role="group"
    :hidden="!retained"
  >
    <slot />
  </div>
</template>
