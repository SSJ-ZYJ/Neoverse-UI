<script setup lang="ts">
import { attachLayoutReflow } from '@neoverse-ui/motion';
import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  type FileUploadValidationOptions,
  formatFileSize,
  formatUploadRejections,
  resolveFileUploadLimits,
  validateUploadFiles,
} from '@neoverse-ui/tokens';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId } from 'vue';
import type { FileUploadItem, FileUploadProps, FileUploadRejection } from '../../types/expansion';
import UiProgress from '../display/UiProgress.vue';
import { presence } from '../motion/presence';
import { resolveAriaInvalid } from './form-control';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FileUploadProps>(), {
  multiple: false,
  validation: 'none',
  disabled: false,
  readonly: false,
  label: 'Drop files here or browse',
  description: 'Files are validated locally before upload.',
  buttonLabel: 'Select files',
  removeLabel: 'Remove',
  retryLabel: 'Retry',
});

const emit = defineEmits<{
  'update:modelValue': [items: FileUploadItem[]];
  select: [files: File[]];
  reject: [rejections: FileUploadRejection[]];
  remove: [id: string];
  retry: [id: string];
}>();

const attrs = useAttrs();
const inputId = `${useId()}-file-input`;
const inputRef = ref<HTMLInputElement | null>(null);
const dropzone = ref<HTMLButtonElement | null>(null);
const list = ref<HTMLUListElement | null>(null);
let stopReflow: (() => void) | undefined;

onMounted(() => {
  const group = list.value;
  if (group) stopReflow = attachLayoutReflow(group, group, '.ui-file-upload__item');
});
onBeforeUnmount(() => stopReflow?.());

const dragDepth = ref(0);
const feedback = shallowRef<{
  rejections: FileUploadRejection[];
  limits: FileUploadValidationOptions;
}>();
const messages = computed(() =>
  feedback.value
    ? formatUploadRejections(
        feedback.value.rejections,
        feedback.value.limits,
        props.formatRejection,
      )
    : [],
);
let itemSequence = 0;

const blocked = computed(() => props.disabled || props.readonly);
const items = computed(() => props.modelValue ?? []);
const dragging = computed(() => dragDepth.value > 0 && !blocked.value);
const ariaInvalid = computed(() => resolveAriaInvalid(attrs['aria-invalid'], props.validation));
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

function createUploadItem(file: File): FileUploadItem {
  itemSequence += 1;
  return {
    id: `${inputId}-${itemSequence}-${file.name}`,
    name: file.name,
    size: file.size,
    type: file.type,
    status: 'idle',
    progress: 0,
    file,
  };
}

function handleIncomingFiles(fileList: FileList | readonly File[] | null | undefined): void {
  if (blocked.value || !fileList || fileList.length === 0) return;
  const limits = resolveFileUploadLimits(props, items.value.length);
  const result = validateUploadFiles(fileList, limits);

  feedback.value = result.rejections.length ? { rejections: result.rejections, limits } : undefined;
  if (result.rejections.length > 0) {
    emit('reject', result.rejections);
  }
  if (result.accepted.length > 0) {
    const created = result.accepted.map(createUploadItem);
    const next = props.multiple ? [...items.value, ...created] : created.slice(0, 1);
    emit('select', result.accepted);
    emit('update:modelValue', next);
  }
}

function openPicker(): void {
  if (blocked.value) return;
  inputRef.value?.click();
}

function onInputChange(event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  handleIncomingFiles(input.files);
  input.value = '';
}

function onDragEnter(event: DragEvent): void {
  if (blocked.value) return;
  event.preventDefault();
  dragDepth.value += 1;
}

function onDragOver(event: DragEvent): void {
  if (blocked.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
}

function onDragLeave(event: DragEvent): void {
  if (blocked.value) return;
  event.preventDefault();
  dragDepth.value = Math.max(0, dragDepth.value - 1);
}

function onDrop(event: DragEvent): void {
  if (blocked.value) return;
  event.preventDefault();
  dragDepth.value = 0;
  handleIncomingFiles(event.dataTransfer?.files);
}

function removeItem(id: string): void {
  if (blocked.value) return;
  emit('remove', id);
  emit(
    'update:modelValue',
    items.value.filter((item) => item.id !== id),
  );
}

function retireRow(element: Element) {
  if (element.contains(element.ownerDocument.activeElement)) {
    dropzone.value?.focus({ preventScroll: true });
  }
  element.setAttribute('inert', '');
  element.setAttribute('aria-hidden', 'true');
}

function retireAlert(element: Element) {
  element.setAttribute('aria-hidden', 'true');
  element.firstElementChild?.removeAttribute('role');
}

function retryItem(id: string): void {
  if (blocked.value) return;
  emit('retry', id);
}

function markPointerFocus(event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement;
  target.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(target.ownerDocument);
}

function clearPointerFocus(event: FocusEvent): void {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}
</script>

<template>
  <div
    v-bind="forwardedAttrs"
    :class="['ui-file-upload', attrs.class]"
    :style="attrs.style"
    :data-validation="props.validation"
    :data-disabled="props.disabled ? '' : undefined"
    :data-readonly="props.readonly ? '' : undefined"
  >
    <input
      :id="inputId"
      ref="inputRef"
      class="ui-file-upload__input"
      type="file"
      tabindex="-1"
      :name="props.name"
      :accept="props.accept"
      :multiple="props.multiple"
      :disabled="blocked"
      :aria-hidden="true"
      @change="onInputChange"
    >

    <button
      ref="dropzone"
      type="button"
      class="ui-file-upload__dropzone"
      :data-ui-radius="props.radius"
      :disabled="props.disabled"
      :aria-label="props.ariaLabel ?? props.label"
      :aria-disabled="blocked ? 'true' : undefined"
      :aria-invalid="ariaInvalid"
      :data-dragging="dragging ? 'true' : undefined"
      @click="openPicker"
      @dragenter="onDragEnter"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
      @pointerdown="markPointerFocus"
      @blur="clearPointerFocus"
    >
      <slot name="dropzone" :dragging="dragging" :disabled="blocked" :open="openPicker">
        <svg class="ui-file-upload__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <span class="ui-file-upload__title">{{ props.label }}</span>
        <span v-if="props.description" class="ui-file-upload__description">{{
          props.description
        }}</span>
        <span class="ui-button ui-button--secondary ui-button--sm">{{ props.buttonLabel }}</span>
      </slot>
    </button>

    <div class="ui-file-upload__feedback" :data-open="messages.length > 0 || undefined">
      <Transition name="nv" @before-leave="retireAlert">
        <div v-if="messages.length" v-bind="presence('fade')">
          <ul class="ui-file-upload__errors" role="alert">
            <li v-for="message in messages" :key="message">{{ message }}</li>
          </ul>
        </div>
      </Transition>
    </div>

    <ul ref="list" class="ui-file-upload__list" :aria-hidden="!items.length || undefined">
      <TransitionGroup name="nv" move-class="ui-file-upload__reflow" @before-leave="retireRow">
        <li
          v-for="item in items"
          :key="item.id"
          data-neoverse-motion-content
          class="ui-file-upload__item"
          :data-status="item.status ?? 'idle'"
        >
          <slot
            name="item"
            :item="item"
            :remove="() => removeItem(item.id)"
            :retry="() => retryItem(item.id)"
          >
            <div class="ui-file-upload__item-header" data-neoverse-content-reveal>
              <div class="ui-file-upload__meta">
                <span class="ui-file-upload__name">{{ item.name }}</span>
                <span class="ui-file-upload__details">
                  <span>{{ formatFileSize(item.size) }}</span>
                  <span v-if="item.status">{{ item.status }}</span>
                </span>
              </div>

              <div class="ui-file-upload__actions">
                <button
                  v-if="item.status === 'error'"
                  type="button"
                  class="ui-file-upload__action"
                  :disabled="blocked"
                  :aria-label="`${props.retryLabel} ${item.name}`"
                  @pointerdown="markPointerFocus"
                  @blur="clearPointerFocus"
                  @click="retryItem(item.id)"
                >
                  {{ props.retryLabel }}
                </button>
                <button
                  type="button"
                  class="ui-file-upload__action"
                  :disabled="blocked"
                  :aria-label="`${props.removeLabel} ${item.name}`"
                  @pointerdown="markPointerFocus"
                  @blur="clearPointerFocus"
                  @click="removeItem(item.id)"
                >
                  {{ props.removeLabel }}
                </button>
              </div>
            </div>

            <UiProgress
              v-if="item.status === 'uploading'"
              size="sm"
              :value="item.progress ?? 0"
              :aria-label="`Uploading ${item.name}`"
            />

            <div class="ui-file-upload__feedback" :data-open="item.error ? true : undefined">
              <Transition name="nv" @before-leave="retireAlert">
                <div v-if="item.error" v-bind="presence('fade')">
                  <p :key="item.error" class="ui-file-upload__item-error" role="alert">
                    {{ item.error }}
                  </p>
                </div>
              </Transition>
            </div>
          </slot>
        </li>
      </TransitionGroup>
    </ul>
  </div>
</template>
