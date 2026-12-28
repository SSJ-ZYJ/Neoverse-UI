<script setup lang="ts">
import { motionRoles, resolveMotionDuration, resolveMotionEasing } from '@neoverse-ui/motion';
import { computed, ref, useAttrs, useId, type VNodeChild, watchPostEffect } from 'vue';
import type { FieldControlAttrs, FieldProps } from '../../types';
import { presence } from '../motion/presence';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FieldProps>(), {
  validation: 'none',
  required: false,
  disabled: false,
});
const attrs = useAttrs();
const slots = defineSlots<{
  default?: (props: { controlAttrs: FieldControlAttrs }) => VNodeChild;
  label?: () => VNodeChild;
  description?: () => VNodeChild;
  message?: () => VNodeChild;
}>();
const generatedId = useId();
const descriptionId = computed(
  () => props.descriptionId ?? `${props.controlId ?? generatedId}-description`,
);
const messageId = computed(() => props.messageId ?? `${props.controlId ?? generatedId}-message`);
const hasLabel = computed(() => Boolean(props.label || slots.label || props.required));
const hasDescription = computed(() => Boolean(props.description || slots.description));
const message = ref<HTMLParagraphElement | null>(null);

// Watch the rendered copy, including scoped slot updates, without remounting
// any interactive content or changing the control's description target.
watchPostEffect((onCleanup) => {
  const element = message.value;
  const view = element?.ownerDocument.defaultView;
  if (!element || !view?.MutationObserver || !element.animate) return;
  let text = element.textContent;
  let change: Animation | undefined;
  const observer = new view.MutationObserver(() => {
    if (text === element.textContent) return;
    text = element.textContent;
    if (view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration = resolveMotionDuration(motionRoles.enter.duration, element);
    if (duration <= 1 || change?.playState === 'running') return;
    change = element.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration,
      easing: resolveMotionEasing(motionRoles.enter.easing, element),
    });
  });
  observer.observe(element, { subtree: true, childList: true, characterData: true });
  onCleanup(() => {
    observer.disconnect();
    change?.cancel();
  });
});

function releaseMessage(element: Element) {
  element.setAttribute('inert', '');
  element.setAttribute('aria-hidden', 'true');
  element.firstElementChild?.removeAttribute('id');
}

function controlAttrs(): FieldControlAttrs {
  const describedBy = [
    hasDescription.value ? descriptionId.value : undefined,
    props.message || slots.message ? messageId.value : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    ...(props.controlId ? { id: props.controlId } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(props.required ? { required: true } : {}),
    ...(props.disabled ? { disabled: true } : {}),
  };
}

const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="forwardedAttrs"
    class="ui-field"
    data-neoverse-size-motion
    :class="attrs.class"
    :style="attrs.style"
    :data-validation="props.validation"
    :data-disabled="props.disabled || undefined"
    :aria-disabled="props.disabled || undefined"
  >
    <div v-if="hasLabel" class="ui-field__label-row">
      <component
        :is="props.controlId ? 'label' : 'span'"
        class="ui-field__label"
        :for="props.controlId || undefined"
      >
        <span class="ui-field__label-content" data-neoverse-size-motion-label="flow">
          <span><slot name="label">{{ props.label }}</slot></span>
        </span>
      </component>
      <span v-if="props.required" class="ui-field__required" aria-hidden="true">*</span>
    </div>

    <p
      v-if="hasDescription"
      :id="descriptionId"
      class="ui-field__description"
      data-neoverse-size-motion-label="flow"
    >
      <span><slot name="description">{{ props.description }}</slot></span>
    </p>

    <div class="ui-field__control">
      <slot :control-attrs="controlAttrs()" />
    </div>

    <div
      class="ui-field__feedback"
      :data-open="Boolean(props.message || slots.message) || undefined"
    >
      <Transition name="nv" @before-leave="releaseMessage">
        <div v-if="props.message || slots.message" v-bind="presence('fade')">
          <p
            ref="message"
            :id="messageId"
            class="ui-field__message"
            data-neoverse-size-motion-label="flow"
          >
            <span><slot name="message">{{ props.message }}</slot></span>
          </p>
        </div>
      </Transition>
    </div>
  </div>
</template>
