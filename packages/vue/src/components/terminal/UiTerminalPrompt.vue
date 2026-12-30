<script setup lang="ts">
import { type InputCaret, syncCaretFlight, syncInputCaret } from '@neoverse-ui/motion';
import { computed, onBeforeUnmount, ref, shallowRef, useAttrs, useId, watch } from 'vue';
import type { TerminalPromptProps, TerminalPromptSegment } from '../../types';
import UiSpinner from '../display/UiSpinner.vue';
import { deferPointerFocus, watchCaretSelection } from '../motion/caret-motion';
import TerminalPromptSegments from './TerminalPromptSegments.vue';
import TerminalScrollRow from './TerminalScrollRow.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TerminalPromptProps>(), {
  type: 'text',
  symbol: '❯',
  segments: () => [],
  preset: 'tokyo-night',
  disabled: false,
  readonly: false,
  busy: false,
  error: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
defineSlots<{
  context?: () => unknown;
  segment?: (props: { segment: TerminalPromptSegment }) => unknown;
}>();
const attrs = useAttrs();
const generatedId = useId();
const inputElement = ref<HTMLInputElement | null>(null);
const focused = ref(false);
const composing = ref(false);
const caret = shallowRef<InputCaret | null>(null);
const scrollOffset = computed(() => caret.value?.scroll ?? 0);
const caretPrefix = computed(() => caret.value?.text.slice(0, caret.value.index) ?? '');
const caretHolding = ref(false);
let holdTimer: ReturnType<typeof setTimeout> | undefined;
let pointerFocusing = false;
let cancelPointerFocus: (() => void) | undefined;
let stopSelectionWatch: (() => void) | undefined;
const resolvedId = computed(
  () => props.id ?? (typeof attrs.id === 'string' ? attrs.id : generatedId),
);
const readOnly = computed(() => props.readonly || props.busy);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, id: _id, ...rest } = attrs;
  if (props.busy) rest['aria-busy'] = true;
  return rest;
});
const value = computed({
  get: () => props.modelValue ?? '',
  set: (next: string) => emit('update:modelValue', next),
});
const suffix = computed(() => {
  const suggestion = props.suggestion ?? '';
  if (
    !focused.value ||
    !caret.value ||
    caret.value.masked ||
    caret.value.index !== caret.value.text.length ||
    composing.value ||
    props.disabled ||
    readOnly.value ||
    props.type === 'password' ||
    !value.value ||
    !suggestion.startsWith(value.value)
  )
    return '';
  return suggestion.slice(value.value.length);
});
// The prompt draws its own breathing caret; every state that needs precise
// native editing keeps the browser caret instead.
const drawsCaret = computed(
  () =>
    focused.value &&
    !composing.value &&
    !props.disabled &&
    !readOnly.value &&
    caret.value?.masked === (props.type === 'password'),
);
// Editing keeps the caret solid for one blink cycle before it breathes again.
function holdCaret() {
  if (!drawsCaret.value) return;
  caretHolding.value = true;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    caretHolding.value = false;
  }, 600);
}
function clearPointerFocus() {
  pointerFocusing = false;
  cancelPointerFocus?.();
  cancelPointerFocus = undefined;
}
watch(focused, (active) => {
  stopSelectionWatch?.();
  stopSelectionWatch = active
    ? watchCaretSelection(() => inputElement.value, syncEditor)
    : undefined;
});
onBeforeUnmount(() => {
  clearTimeout(holdTimer);
  clearPointerFocus();
  stopSelectionWatch?.();
});

function syncEditor() {
  clearPointerFocus();
  const editor = inputElement.value;
  caret.value = editor && focused.value ? syncInputCaret(editor, caret.value) : null;
}
function onPointerDown() {
  if (!focused.value) pointerFocusing = true;
}
function onFocus() {
  focused.value = true;
  if (pointerFocusing) {
    cancelPointerFocus?.();
    cancelPointerFocus = deferPointerFocus(syncEditor);
  } else {
    syncEditor();
  }
}
function onBlur() {
  clearPointerFocus();
  focused.value = false;
  caret.value = null;
}
watch(
  () => [props.modelValue, props.suggestion, props.type],
  () => {
    if (focused.value) syncEditor();
  },
  { flush: 'post' },
);
const caretGlyph = ref<HTMLElement>();
watch(
  [caret, caretGlyph],
  ([next, glyph], [previous]) => {
    if (next && glyph) syncCaretFlight(glyph, next.text, next.scroll !== previous?.scroll);
  },
  { flush: 'post' },
);

function focus() {
  inputElement.value?.focus();
}

defineExpose({ focus, inputElement });
</script>

<template>
  <div
    :class="['ui-terminal-prompt', attrs.class]"
    :style="attrs.style"
    :data-preset="props.preset"
    :data-error="props.error ? 'true' : 'false'"
    :data-disabled="props.disabled ? 'true' : 'false'"
    :data-caret="props.busy ? 'hidden' : drawsCaret ? 'overlay' : 'native'"
  >
    <TerminalScrollRow
      v-if="props.segments.length > 0 || $slots.context"
      viewport-class="ui-terminal-prompt__context"
    >
      <slot name="context">
        <TerminalPromptSegments :segments="props.segments">
          <template v-if="$slots.segment" #segment="{ segment }">
            <slot name="segment" :segment="segment" />
          </template>
        </TerminalPromptSegments>
      </slot>
    </TerminalScrollRow>
    <label class="ui-terminal-prompt__entry" :for="resolvedId">
      <span class="ui-terminal-prompt__symbol" aria-hidden="true">{{ props.symbol }}</span>
      <span class="ui-terminal-prompt__input-wrap">
        <span v-if="suffix" class="ui-terminal-prompt__ghost" aria-hidden="true">
          <span :style="{ transform: `translateX(${-scrollOffset}px)` }"
            ><span class="ui-terminal-prompt__ghost-prefix">{{ value }}</span
            ><span class="ui-terminal-prompt__ghost-suffix">{{ suffix }}</span></span
          >
        </span>
        <input
          ref="inputElement"
          v-model="value"
          v-bind="forwardedAttrs"
          :id="resolvedId"
          class="ui-terminal-prompt__editor"
          :type="props.type"
          :disabled="props.disabled"
          :readonly="readOnly"
          :aria-label="props.label"
          :aria-invalid="props.error || undefined"
          :autocomplete="typeof attrs.autocomplete === 'string' ? attrs.autocomplete : 'off'"
          :autocapitalize="typeof attrs.autocapitalize === 'string' ? attrs.autocapitalize : 'off'"
          :spellcheck="attrs.spellcheck === true || attrs.spellcheck === 'true'"
          @pointerdown="onPointerDown"
          @focus="onFocus"
          @blur="onBlur"
          @input="
            syncEditor();
            holdCaret();
          "
          @select="
            syncEditor();
            holdCaret();
          "
          @click="syncEditor"
          @keyup="syncEditor"
          @scroll="syncEditor"
          @compositionstart="composing = true"
          @compositionend="
            composing = false;
            syncEditor();
          "
        >
        <UiSpinner
          v-if="props.busy"
          size="sm"
          class="ui-terminal-prompt__busy"
          aria-hidden="true"
        />
        <span
          v-if="drawsCaret"
          class="ui-terminal-prompt__caret"
          :class="{ 'ui-terminal-prompt__caret--holding': caretHolding }"
          aria-hidden="true"
        >
          <span :style="{ transform: `translateX(${-scrollOffset}px)` }"
            ><span class="ui-terminal-prompt__caret-prefix">{{ caretPrefix }}</span
            ><span ref="caretGlyph" class="ui-terminal-prompt__caret-glyph"></span></span
          >
        </span>
      </span>
    </label>
  </div>
</template>
