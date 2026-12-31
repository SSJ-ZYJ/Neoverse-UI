<script setup lang="ts">
import {
  bindScrollbar,
  prefersNativeDocumentScrollbar,
  type ScrollbarBinding,
  type ScrollbarState,
} from '@neoverse-ui/overlay-runtime';
import { computed, onMounted, ref, shallowRef, watch, watchPostEffect } from 'vue';
import type { ScrollbarProps } from '../../types';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ScrollbarProps>(), {
  autoHideMs: 1200,
  minThumbRatio: 0.1,
  hideNative: true,
});
const nativeDocument = ref(false);
const horizontal = computed(() => props.orientation === 'horizontal');
const thumbStyle = computed(() => {
  const ratio = state.value?.ratio ?? 1;
  return {
    [horizontal.value ? 'width' : 'height']: `${ratio * 100}%`,
    [horizontal.value ? 'left' : 'top']: `${(state.value?.progress ?? 0) * (100 - ratio * 100)}%`,
  };
});
const local = computed(() => props.target !== undefined);
const nativeOnly = computed(() => props.nativeOnly || (!local.value && nativeDocument.value));
const track = ref<HTMLElement>();
const thumb = ref<HTMLElement>();
const state = shallowRef<ScrollbarState>();
let binding: ScrollbarBinding | undefined;

onMounted(() => {
  nativeDocument.value = prefersNativeDocumentScrollbar();
  watchPostEffect((cleanup) => {
    const { target, autoHideMs, minThumbRatio, hideNative } = props;
    if (nativeOnly.value || target === null || !track.value || !thumb.value) return;
    binding = bindScrollbar(
      track.value,
      thumb.value,
      {
        target,
        autoHideMs,
        minThumbRatio,
        hideNative,
        horizontal: horizontal.value,
        useScrollTimeline: true,
      },
      (next) => {
        state.value = next;
      },
    );
    cleanup(() => {
      binding?.destroy();
      binding = undefined;
      state.value = undefined;
    });
  });
});
watch(
  () => props.refreshKey,
  () => binding?.refresh(),
  { flush: 'post' },
);
</script>

<template>
  <template v-if="props.orientation === 'both'">
    <UiScrollbar v-bind="{ ...$attrs, ...props }" orientation="vertical" />
    <UiScrollbar v-bind="props" orientation="horizontal" />
  </template>
  <div
    v-else
    ref="track"
    v-bind="$attrs"
    :data-orientation="horizontal ? 'horizontal' : 'vertical'"
    class="ui-scrollbar"
    :class="{ 'ui-scrollbar--dragging': state?.dragging }"
    :style="{ opacity: state?.visible ? 1 : 0, pointerEvents: state?.visible ? 'auto' : 'none' }"
    :hidden="nativeOnly || props.target === null"
    :data-scrollbar-scope="local ? 'container' : 'document'"
    :data-visible="state?.visible ? 'true' : 'false'"
    :data-native-only="nativeOnly || undefined"
    :data-hide-native="props.hideNative && !nativeOnly && props.target !== null ? 'true' : 'false'"
    aria-hidden="true"
  >
    <div ref="thumb" class="ui-scrollbar__thumb" :style="thumbStyle" />
  </div>
</template>
