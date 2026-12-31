<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, ref, watch } from 'vue';
import type { AvatarProps } from '../../types';

const props = withDefaults(defineProps<AvatarProps>(), {
  size: 'md',
  shape: 'rounded',
  placeholder: 'initials',
});
const image = ref<HTMLImageElement | null>(null);
const status = ref<'pending' | 'ready' | 'failed'>('pending');
watch(
  () => props.src,
  () => {
    status.value = 'pending';
  },
);
watch(image, (element) => {
  // A cached image can finish before hydration attaches the load listener.
  if (element?.complete && element.naturalWidth > 0) status.value = 'ready';
});

function settleImage(event: Event) {
  if (event.currentTarget !== image.value) return;
  status.value = event.type === 'load' ? 'ready' : 'failed';
}

function deriveInitials(name: string) {
  const trimmed = name.trim();
  // Short Han names are addressed by the given name at the end.
  if (/^\p{Script=Han}{1,4}$/u.test(trimmed)) return [...trimmed].slice(-2).join('');
  const words = trimmed.split(/\s+/u).filter(Boolean);
  if (words.length > 1)
    return words
      .slice(0, 2)
      .map((word) => [...word][0])
      .join('')
      .toLocaleUpperCase();
  return [...(words[0] ?? '?')].slice(0, 2).join('').toLocaleUpperCase();
}

const initials = computed(() => {
  if (props.fallback) return props.fallback;
  return deriveInitials(props.name);
});
</script>

<template>
  <span
    class="ui-avatar"
    data-neoverse-size-motion
    :class="[getSurfaceClass('auto', 'group'), `ui-avatar--${size}`, `ui-avatar--${shape}`]"
    role="img"
    :aria-label="name"
    data-surface="auto"
    :data-ui-radius="props.radius"
  >
    <img
      v-if="src && status !== 'failed'"
      :key="src"
      ref="image"
      class="ui-avatar__image"
      :data-ready="status === 'ready' ? '' : undefined"
      :src="src"
      alt=""
      loading="lazy"
      decoding="async"
      @load="settleImage"
      @error="settleImage"
    >
    <span v-if="placeholder === 'icon'" class="ui-avatar__icon" aria-hidden="true">
      <slot name="icon">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z"
          />
        </svg>
      </slot>
    </span>
    <span v-else class="ui-avatar__fallback" aria-hidden="true">{{ initials }}</span>
  </span>
</template>
