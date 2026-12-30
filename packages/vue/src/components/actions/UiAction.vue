<script setup lang="ts">
import { markControlPointerFocus } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, useAttrs } from 'vue';
import type { ActionProps, ActionScale, ActionSize, ButtonVariant } from '../../types';
import {
  actionScaleClasses,
  actionSizeClasses,
  actionStretchClasses,
  buttonBaseClasses,
  buttonVariantClasses,
} from './classes';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ActionProps>(), {
  as: 'a',
  variant: 'primary',
  size: 'md',
  scale: 'md',
  type: 'button',
  disabled: false,
  stretch: false,
  surface: 'auto',
});

const attrs = useAttrs();
const tag = computed(() => props.as);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  if (!props.disabled) {
    return rest;
  }

  const { href: _href, to: _to, tabindex: _tabindex, ...disabledRest } = rest;
  return disabledRest;
});
const targetProps = computed(() => {
  if (props.as === 'button') {
    return {
      type: props.type,
      disabled: props.disabled,
    };
  }

  return props.disabled || props.href === undefined ? {} : { href: props.href };
});
const classes = computed(() => [
  buttonBaseClasses,
  'ui-action',
  getSurfaceClass(props.surface, 'control'),
  buttonVariantClasses[props.variant as ButtonVariant] ?? buttonVariantClasses.primary,
  actionSizeClasses[props.size as ActionSize] ?? actionSizeClasses.md,
  actionScaleClasses[props.scale as ActionScale] ?? actionScaleClasses.md,
  props.stretch ? actionStretchClasses : '',
]);

function handleDisabledClick(event: MouseEvent): void {
  if (!props.disabled) {
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
}
</script>

<template>
  <!-- biome-ignore lint/a11y/noStaticElementInteractions: the polymorphic tag is a consumer-provided interactive destination. -->
  <component
    :is="tag"
    @pointerdown="markControlPointerFocus"
    data-neoverse-size-motion
    v-bind="{ ...forwardedAttrs, ...targetProps }"
    :aria-disabled="props.as === 'button' ? undefined : props.disabled || undefined"
    :tabindex="props.disabled ? -1 : (attrs.tabindex as number | string | undefined)"
    :data-surface="props.surface"
    :data-ui-radius="props.radius"
    :class="[classes, attrs.class]"
    :style="attrs.style"
    @click.capture="handleDisabledClick"
  >
    <span v-if="$slots.leading" class="ui-action__leading" aria-hidden="true">
      <slot name="leading" />
    </span>
    <span class="ui-action__content" data-neoverse-size-motion-label><slot /></span>
    <span v-if="$slots.trailing" class="ui-action__trailing" aria-hidden="true">
      <slot name="trailing" />
    </span>
    <slot name="decoration" />
  </component>
</template>
