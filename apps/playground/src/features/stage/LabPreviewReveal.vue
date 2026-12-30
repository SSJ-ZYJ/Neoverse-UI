<script setup lang="ts">
import { layoutHandoffAttribute, prefersReducedMotion } from '@neoverse-ui/motion';
import { computed } from 'vue';
import type { Locale } from '../../content/playground-content';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import LabPreviewSkeleton from './LabPreviewSkeleton.vue';
import { previewLayout } from './preview-layout';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  specimen: LabSpecimen;
  family: LabFamilyEntry;
  locale: Locale;
  pending: boolean;
  failed?: boolean;
}>();

// Only a cold preview has a skeleton to crossfade. Direct and cached entries
// keep their normal spatial entrance without animating a second opacity layer.
const fromSkeleton = props.pending;
const layout = computed(() => previewLayout(props.specimen, props.family));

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
      <LabPreviewSkeleton :layout="layout" :locale="locale" />
    </div>
    <div
      v-else
      v-bind="$attrs"
      :data-playground-preview-enter="failed ? undefined : fromSkeleton ? 'fade' : 'move'"
    >
      <LabPreviewSkeleton v-if="failed" :layout="layout" :locale="locale" failed />
      <slot v-else />
    </div>
  </Transition>
</template>
