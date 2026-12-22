<script setup lang="ts">
import { layoutHandoffAttribute, prefersReducedMotion } from '@neoverse-ui/motion';
import type { Locale } from '../../content/playground-content';
import LabPreviewSkeleton from './LabPreviewSkeleton.vue';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  canvas: 'docs' | 'stage';
  locale: Locale;
  pending: boolean;
  failed?: boolean;
}>();

// Only a cold preview has a skeleton to crossfade. Direct and cached entries
// keep their normal spatial entrance without animating a second opacity layer.
const fromSkeleton = props.pending;

function retireSkeleton(element: Element) {
  element.setAttribute('inert', '');
  element.removeAttribute(layoutHandoffAttribute);
}
</script>

<template>
  <Transition
    name="playground-swap"
    type="animation"
    :css="fromSkeleton && !prefersReducedMotion()"
    @before-leave="retireSkeleton"
  >
    <div
      v-if="pending"
      :class="$attrs.class"
      :data-neoverse-layout-handoff="$attrs[layoutHandoffAttribute]"
      aria-busy="true"
    >
      <LabPreviewSkeleton :canvas="canvas" :locale="locale" />
    </div>
    <div
      v-else
      v-bind="$attrs"
      :data-playground-preview-enter="failed ? undefined : fromSkeleton ? 'fade' : 'move'"
    >
      <LabPreviewSkeleton v-if="failed" :canvas="canvas" :locale="locale" failed />
      <slot v-else />
    </div>
  </Transition>
</template>
