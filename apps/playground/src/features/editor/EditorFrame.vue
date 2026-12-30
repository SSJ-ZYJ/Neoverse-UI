<script setup lang="ts">
import type { Material } from '@neoverse-ui/tokens';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Locale } from '../../content/playground-content';
import { resolvedTheme } from '../../runtime/theme-state';
import { specimenById } from '../catalogue/lab-modules';
import { inspectSource } from './bindings';
import { compile } from './compile';
import type { Draft } from './drafts';
import { frameDocument } from './frame-document';

const props = defineProps<{ draft: Draft; locale: Locale; material: Material }>();
const emit = defineEmits<{ reference: [hash: string] }>();
const frame = ref<HTMLIFrameElement>();
const height = ref(0);
const ready = ref(false);
const { draft } = props;
let revision = 0;
let last: { source: string; code: ReturnType<typeof compile> } | undefined;

function render() {
  try {
    const { instrumented, components, values } = inspectSource(draft.source, draft.adapter);
    if (last?.source !== instrumented) {
      last = { source: instrumented, code: compile(instrumented, draft.adapter) };
    }
    draft.components = components;
    frame.value?.contentWindow?.postMessage(
      { type: 'render', adapter: draft.adapter, revision, values, ...last.code },
      '*',
    );
  } catch (error) {
    draft.components = [];
    draft.error = error instanceof Error ? error.message : String(error);
    draft.pending = false;
  }
}

watch([ready, () => draft.source], ([loaded], previous, onCleanup) => {
  if (!loaded) return;
  revision++;
  draft.pending = true;
  if (!previous[0] || draft.components.length) return render();
  const timer = window.setTimeout(render, 180);
  onCleanup(() => window.clearTimeout(timer));
});
watch([ready, resolvedTheme, () => props.material], ([loaded, theme, material]) => {
  if (loaded)
    frame.value?.contentWindow?.postMessage(
      { type: 'appearance', theme, material, lang: props.locale === 'zh' ? 'zh-CN' : 'en' },
      '*',
    );
});

function receive({ source, data }: MessageEvent) {
  if (source !== frame.value?.contentWindow || !data) return;
  if (data.type === 'ready') ready.value = true;
  if (data.type === 'height' && Number.isFinite(data.height)) {
    height.value = Math.min(4096, Math.max(0, data.height));
  }
  if (
    data.type === 'reference' &&
    typeof data.hash === 'string' &&
    data.hash.startsWith('#/view/') &&
    specimenById(data.hash.slice(7))
  ) {
    emit('reference', data.hash);
  }
  if (data.revision !== revision) return;
  if (data.type === 'error' || data.type === 'rendered') {
    draft.pending = false;
    draft.error = data.type === 'error' ? String(data.message) : '';
  }
}
onMounted(() => window.addEventListener('message', receive));
onBeforeUnmount(() => window.removeEventListener('message', receive));
</script>

<template>
  <iframe
    ref="frame"
    sandbox="allow-scripts"
    referrerpolicy="no-referrer"
    class="playground-edit-frame"
    :title="draft.filename"
    :height="height"
    :srcdoc="frameDocument"
  />
</template>
