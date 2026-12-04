<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useId, watch } from 'vue';
import type { TerminalPromptProps, TerminalPromptSegment } from '../../types';
import { deferPointerFocus, slideCaret, watchCaretSelection } from '../motion/caret-motion';
import TerminalPromptSegments from './TerminalPromptSegments.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TerminalPromptProps>(), {
  type: 'text',
  symbol: '❯',
  segments: () => [],
  preset: 'tokyo-night',
  disabled: false,
  readonly: false,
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
const atEnd = ref(false);
const scrollOffset = ref(0);
const caretOffset = ref<number | null>(null);
const caretHolding = ref(false);
let holdTimer: ReturnType<typeof setTimeout> | undefined;
let pointerFocusing = false;
let cancelPointerFocus: (() => void) | undefined;
let stopSelectionWatch: (() => void) | undefined;
const resolvedId = computed(
  () => props.id ?? (typeof attrs.id === 'string' ? attrs.id : generatedId),
);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, id: _id, ...rest } = attrs;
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
    !atEnd.value ||
    composing.value ||
    props.disabled ||
    props.readonly ||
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
    !props.readonly &&
    props.type !== 'password' &&
    caretOffset.value !== null,
);
const caretPrefix = computed(() => value.value.slice(0, caretOffset.value ?? 0));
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
  atEnd.value =
    !!editor &&
    editor.selectionStart === editor.value.length &&
    editor.selectionEnd === editor.value.length;
  scrollOffset.value = editor?.scrollLeft ?? 0;
  caretOffset.value =
    editor && editor.selectionStart !== null && editor.selectionStart === editor.selectionEnd
      ? editor.selectionStart
      : null;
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
  caretOffset.value = null;
}
watch(
  () => [props.modelValue, props.suggestion],
  () => {
    if (focused.value) syncEditor();
  },
  { flush: 'post' },
);
const caretGlyph = ref<HTMLElement>();
let caretLeft: number | null = null;
let caretScroll = 0;
// A new caret position slides from the previous one instead of jumping.
watch(
  [caretPrefix, scrollOffset, drawsCaret, value],
  () => {
    caretLeft = slideCaret(
      caretGlyph.value,
      caretLeft,
      value.value,
      scrollOffset.value !== caretScroll,
    );
    caretScroll = scrollOffset.value;
  },
  { flush: 'post' },
);

function focus() {
  inputElement.value?.focus();
}

defineExpose({ focus });
</script>

<template>
  <div
    :class="['ui-terminal-prompt', attrs.class]"
    :style="attrs.style"
    :data-preset="props.preset"
    :data-error="props.error ? 'true' : 'false'"
    :data-disabled="props.disabled ? 'true' : 'false'"
    :data-caret="drawsCaret ? 'overlay' : 'native'"
  >
    <div v-if="props.segments.length > 0 || $slots.context" class="ui-terminal-prompt__context">
      <slot name="context">
        <TerminalPromptSegments :segments="props.segments">
          <template v-if="$slots.segment" #segment="{ segment }">
            <slot name="segment" :segment="segment" />
          </template>
        </TerminalPromptSegments>
      </slot>
    </div>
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
          :readonly="props.readonly"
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
