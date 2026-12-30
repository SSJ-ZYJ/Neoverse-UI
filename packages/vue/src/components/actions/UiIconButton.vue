<script setup lang="ts">
import { markControlPointerFocus } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, useAttrs } from 'vue';
import type { ButtonSize, ButtonVariant, IconButtonProps } from '../../types';
import { presence } from '../motion/presence';
import {
  buttonBaseClasses,
  buttonVariantClasses,
  iconButtonSizeClasses,
  iconButtonStretchSizeClasses,
} from './classes';
import UiLoadingIndicator from './UiLoadingIndicator.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<IconButtonProps>(), {
  as: 'button',
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  stretch: false,
  surface: 'auto',
});

const attrs = useAttrs();
const tag = computed(() => props.as);
const isButton = computed(() => props.as === 'button');
const isDisabled = computed(() => props.disabled || props.loading);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, href: _href, ...rest } = attrs;
  if (isButton.value) return rest;
  const { tabindex: _tabindex, ...destinationRest } = rest;
  return destinationRest;
});
const targetProps = computed(() => {
  if (isButton.value) {
    return {
      type: props.type,
      disabled: isDisabled.value,
    };
  }

  return {
    href: isDisabled.value ? undefined : props.href,
    'aria-disabled': isDisabled.value || undefined,
    tabindex: isDisabled.value ? -1 : (attrs.tabindex as number | string | undefined),
  };
});
const ariaBusy = computed<'true' | 'false' | undefined>(() => {
  if (props.loading) return 'true';

  const value = attrs['aria-busy'];
  if (value === true || value === 'true') return 'true';
  if (value === false || value === 'false') return 'false';
  return undefined;
});

const classes = computed(() => [
  buttonBaseClasses,
  'ui-icon-button',
  getSurfaceClass(props.surface, 'control'),
  buttonVariantClasses[props.variant as ButtonVariant] ?? buttonVariantClasses.primary,
  (props.stretch ? iconButtonStretchSizeClasses : iconButtonSizeClasses)[
    props.size as ButtonSize
  ] ?? iconButtonSizeClasses.md,
]);

function handleDisabledClick(event: MouseEvent): void {
  if (!isDisabled.value || isButton.value) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: the polymorphic tag resolves to an interactive button or destination. -->
  <component
    :is="tag"
    v-bind="{ ...forwardedAttrs, ...targetProps }"
    @pointerdown="markControlPointerFocus"
    data-neoverse-size-motion
    :aria-label="props.label"
    :aria-busy="ariaBusy"
    :data-loading="props.loading && !props.disabled ? '' : undefined"
    :data-surface="props.surface"
    :data-ui-radius="props.radius"
    :class="[classes, attrs.class]"
    :style="attrs.style"
    @click.capture="handleDisabledClick"
  >
    <span class="ui-icon-button__content" aria-hidden="true">
      <Transition name="nv">
        <span v-if="props.loading" v-bind="presence('pop')" class="ui-icon-button__spinner">
          <UiLoadingIndicator />
        </span>
      </Transition>
      <span class="ui-icon-button__glyph" :aria-hidden="props.loading || undefined">
        <slot />
      </span>
    </span>
  </component>
</template>
