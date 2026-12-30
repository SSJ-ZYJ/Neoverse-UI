<script setup lang="ts">
import { markControlPointerFocus } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, useAttrs } from 'vue';
import type { ButtonProps, ButtonSize, ButtonVariant } from '../../types';
import { presence } from '../motion/presence';
import {
  buttonBaseClasses,
  buttonSizeClasses,
  buttonStretchSizeClasses,
  buttonVariantClasses,
} from './classes';
import UiLoadingIndicator from './UiLoadingIndicator.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  stretch: false,
  surface: 'auto',
});

const attrs = useAttrs();
const ariaBusy = computed<'true' | 'false' | undefined>(() => {
  if (props.loading) {
    return 'true';
  }

  const value = attrs['aria-busy'];
  if (value === true || value === 'true') {
    return 'true';
  }
  if (value === false || value === 'false') {
    return 'false';
  }

  return undefined;
});

const classes = computed(() => [
  buttonBaseClasses,
  getSurfaceClass(props.surface, 'control'),
  buttonVariantClasses[props.variant as ButtonVariant] ?? buttonVariantClasses.primary,
  (props.stretch ? buttonStretchSizeClasses : buttonSizeClasses)[props.size as ButtonSize] ??
    buttonSizeClasses.md,
]);
</script>

<template>
  <button
    v-bind="attrs"
    @pointerdown="markControlPointerFocus"
    data-neoverse-size-motion
    :type="props.type"
    :disabled="props.disabled || props.loading"
    :aria-busy="ariaBusy"
    :data-loading="props.loading && !props.disabled ? '' : undefined"
    :data-surface="props.surface"
    :data-ui-radius="props.radius"
    :class="[classes, attrs.class]"
  >
    <Transition name="nv">
      <span
        v-if="props.loading || $slots.leading"
        v-bind="presence('pop')"
        class="ui-button__leading"
      >
        <Transition name="nv">
          <span
            v-if="props.loading"
            v-bind="presence('pop')"
            class="ui-button__spinner"
            aria-hidden="true"
          >
            <UiLoadingIndicator />
          </span>
        </Transition>
        <span
          v-if="$slots.leading"
          class="ui-button__leading-placeholder"
          :aria-hidden="props.loading || undefined"
        >
          <slot name="leading" />
        </span>
      </span>
    </Transition>
    <span class="ui-button__content" data-neoverse-size-motion-label>
      <slot />
    </span>
    <span v-if="$slots.trailing" class="ui-button__trailing">
      <slot name="trailing" />
    </span>
  </button>
</template>
