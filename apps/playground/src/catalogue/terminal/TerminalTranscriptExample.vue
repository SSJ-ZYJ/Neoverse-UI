<script setup lang="ts">
import {
  detectTerminalEnvironment,
  readTerminalNavigatorHints,
  type TerminalEnvironmentInfo,
  type TerminalPromptPreset,
  type TerminalPromptSegment,
  type TerminalSegmentIcon,
  type TerminalSurfaceProps,
  type TerminalTitlebar,
  type TerminalWindowAction,
  UiButton,
  UiSelect,
  UiTerminalEcho,
  UiTerminalLine,
  UiTerminalPrompt,
  UiTerminalSurface,
  UiTerminalTranscript,
} from '@neoverse-ui/vue';
import { computed, onMounted, ref, watch } from 'vue';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      titlebar?: TerminalTitlebar;
      preset?: TerminalPromptPreset;
      hostIcon?: TerminalSegmentIcon;
      density?: TerminalSurfaceProps['density'];
      surface?: TerminalSurfaceProps['surface'];
      maximized?: boolean;
      inlineControls?: boolean;
    }
  >(),
  {
    titlebar: 'auto',
    preset: 'tokyo-night',
    hostIcon: 'auto',
    density: 'compact',
    surface: 'auto',
    maximized: false,
    inlineControls: true,
  },
);

const emit = defineEmits<{
  'update:titlebar': [value: TerminalTitlebar];
  'update:preset': [value: TerminalPromptPreset];
  'update:maximized': [value: boolean];
  'update:hostIcon': [value: TerminalSegmentIcon];
}>();

const copy = {
  titlebarLabel: localized('Titlebar style', '标题栏样式'),
  hostIconLabel: localized('Commandline icon', '命令行图标'),
  label: localized('Terminal command', '终端命令'),
  busyLabel: localized('Running command', '命令运行中'),
  placeholder: localized('type a command…', '输入命令…'),
  maximizeWindow: localized('Expand terminal', '展开终端'),
  restoreWindow: localized('Restore window', '还原窗口'),
};

const titlebarOptions = computed(() => [
  { value: 'auto', label: props.locale === 'zh' ? '自动识别' : 'Auto detect' },
  { value: 'default', label: props.locale === 'zh' ? '默认' : 'Default' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
  { value: 'linux', label: 'Linux / GNOME' },
]);

const hostIconOptions = computed(() => [
  { value: 'auto', label: props.locale === 'zh' ? '自动识别系统/应用' : 'Auto (OS / App)' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
  { value: 'linux', label: 'Linux' },
  { value: 'ubuntu', label: 'Ubuntu' },
  { value: 'debian', label: 'Debian' },
  { value: 'arch', label: 'Arch Linux' },
  { value: 'fedora', label: 'Fedora' },
  { value: 'android', label: 'Android' },
  { value: 'ios', label: 'iOS' },
  { value: 'windows-terminal', label: 'Windows Terminal' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'bash', label: 'Bash' },
  { value: 'zsh', label: 'Zsh' },
  { value: 'iterm2', label: 'iTerm2' },
  { value: 'warp', label: 'Warp' },
  { value: 'ghostty', label: 'Ghostty' },
  { value: 'vscode', label: 'VS Code' },
  { value: 'bun', label: 'Bun' },
  { value: 'node', label: 'Node.js' },
  { value: 'terminal', label: props.locale === 'zh' ? '通用终端' : 'Generic terminal' },
]);

const localTitlebar = ref<TerminalTitlebar>(props.titlebar);
const localHostIcon = ref<TerminalSegmentIcon>(props.hostIcon);
const localMaximized = ref(props.maximized);
const localPreset = ref<TerminalPromptPreset>(props.preset);
const presetOptions = [
  { value: 'tokyo-night', label: 'Tokyo Night' },
  { value: 'powerline', label: 'Powerline' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'minimal', label: 'Minimal' },
];
watch(
  () => props.preset,
  (value) => {
    localPreset.value = value;
  },
);
const detectedEnvironment = ref<TerminalEnvironmentInfo | null>(null);

watch(
  () => props.titlebar,
  (value) => {
    localTitlebar.value = value;
  },
);
watch(
  () => props.hostIcon,
  (value) => {
    localHostIcon.value = value;
  },
);
watch(
  () => props.maximized,
  (value) => {
    localMaximized.value = value;
  },
);

onMounted(() => {
  const hints = readTerminalNavigatorHints();
  detectedEnvironment.value = detectTerminalEnvironment(hints);
});

function selectTitlebar(value: string | number) {
  const next = String(value) as TerminalTitlebar;
  localTitlebar.value = next;
  emit('update:titlebar', next);
}

function selectHostIcon(value: string | number) {
  const next = String(value) as TerminalSegmentIcon;
  localHostIcon.value = next;
  emit('update:hostIcon', next);
}

function handleWindowAction(action: TerminalWindowAction) {
  if (action !== 'maximize') return;
  localMaximized.value = !localMaximized.value;
  emit('update:maximized', localMaximized.value);
}

function selectPreset(value: string | number) {
  localPreset.value = String(value) as TerminalPromptPreset;
  emit('update:preset', localPreset.value);
}

type OutputLine = {
  text: string;
  tone: 'normal' | 'muted' | 'success' | 'error';
} & (
  | { kind: 'text'; preformatted?: boolean }
  | { kind: 'command'; segments: readonly TerminalPromptSegment[] }
);

const command = ref('');
const busy = ref(false);
const suggestion = computed(() =>
  command.value && 'echo hello'.startsWith(command.value) ? 'echo hello' : '',
);
const prompt = ref<InstanceType<typeof UiTerminalPrompt> | null>(null);
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(
  new Date(),
);

const hostLabel = computed(() => {
  if (localHostIcon.value !== 'auto') return localHostIcon.value;
  const environment = detectedEnvironment.value;
  if (!environment) return 'neoverse';
  return environment.os !== 'unknown' ? environment.os : (environment.app ?? 'neoverse');
});

const segments = computed<readonly TerminalPromptSegment[]>(() => [
  {
    id: 'host',
    label: hostLabel.value,
    tone: 'host',
    icon: localHostIcon.value,
    iconOnly: true,
  },
  { id: 'path', label: '~/playground', tone: 'path' },
  { id: 'branch', label: 'dev', tone: 'branch', icon: 'branch' },
  { id: 'runtime', label: 'bun v1.4.0', tone: 'runtime', icon: 'auto' },
  { id: 'time', label: clock, tone: 'time', icon: 'time' },
]);

const lines = ref<OutputLine[]>([
  { text: 'Neoverse shell · interactive preview', kind: 'text', tone: 'muted', preformatted: true },
  {
    text: 'Ready. Enter a command to inspect the terminal composition.',
    kind: 'text',
    tone: 'normal',
  },
  {
    text: 'echo hello',
    kind: 'command',
    tone: 'normal',
    segments: segments.value.map((segment) => ({ ...segment })),
  },
]);

function onPromptKeydown(event: KeyboardEvent) {
  if (busy.value || event.isComposing || event.repeat) return;
  if (event.key === 'ArrowRight') {
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const editor = prompt.value?.inputElement;
    const end = command.value.length;
    if (
      suggestion.value.length <= end ||
      editor?.selectionStart !== end ||
      editor.selectionEnd !== end
    ) {
      return;
    }
    event.preventDefault();
    editor.setRangeText(suggestion.value.slice(end), end, end, 'end');
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (event.key !== 'Enter' || !command.value.trim()) return;
  event.preventDefault();
  lines.value.push({
    text: command.value,
    kind: 'command',
    tone: 'normal',
    segments: segments.value.map((segment) => ({ ...segment })),
  });
  command.value = '';
}

function focusOnBackground(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (
    target.classList.contains('ui-terminal-surface__body') ||
    target.classList.contains('ui-terminal-transcript')
  ) {
    prompt.value?.focus();
  }
}
</script>

<template>
  <div class="grid w-full min-w-0 gap-3">
    <div v-if="props.inlineControls" class="flex flex-wrap items-center gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <label for="terminal-titlebar-select" class="text-caption text-secondary">
          {{ localize(copy.titlebarLabel, locale) }}
        </label>
        <UiSelect
          id="terminal-titlebar-select"
          data-terminal-titlebar-select
          :model-value="localTitlebar"
          :options="titlebarOptions"
          :aria-label="localize(copy.titlebarLabel, locale)"
          @update:model-value="selectTitlebar"
        />
      </div>
      <div class="flex min-w-0 items-center gap-2">
        <label for="terminal-icon-select" class="text-caption text-secondary">
          {{ localize(copy.hostIconLabel, locale) }}
        </label>
        <UiSelect
          id="terminal-icon-select"
          data-terminal-icon-select
          :model-value="localHostIcon"
          :options="hostIconOptions"
          :aria-label="localize(copy.hostIconLabel, locale)"
          @update:model-value="selectHostIcon"
        />
      </div>
      <UiSelect
        :model-value="localPreset"
        :options="presetOptions"
        :aria-label="locale === 'zh' ? '提示行预设' : 'Prompt preset'"
        @update:model-value="selectPreset"
      />
      <UiButton data-terminal-busy :aria-pressed="busy" @click="busy = !busy">
        {{ locale === 'zh' ? '等待命令完成' : 'Wait for command' }}
      </UiButton>
    </div>

    <UiTerminalSurface
      title="neoverse / session"
      class="w-full"
      :titlebar="localTitlebar"
      :maximized="localMaximized"
      :density="props.density"
      :surface="props.surface"
      :maximize-label="localize(copy.maximizeWindow, locale)"
      :restore-label="localize(copy.restoreWindow, locale)"
      @window-action="handleWindowAction"
      @click="focusOnBackground"
    >
      <div class="flex min-w-0 flex-col gap-2">
        <UiTerminalTranscript
          label="Terminal history"
          :style="{ maxHeight: localMaximized ? 'none' : '9rem' }"
        >
          <template v-for="(line, index) in lines" :key="index">
            <UiTerminalEcho
              v-if="line.kind === 'command'"
              :text="line.text"
              :segments="line.segments"
              :preset="localPreset"
            />
            <UiTerminalLine
              v-else
              :text="line.text"
              :kind="line.kind"
              :tone="line.tone"
              :preformatted="line.preformatted ?? false"
            />
          </template>
        </UiTerminalTranscript>
        <UiTerminalPrompt
          ref="prompt"
          v-model="command"
          :suggestion="suggestion"
          :busy="busy"
          :label="localize(busy ? copy.busyLabel : copy.label, locale)"
          :segments="segments"
          :preset="localPreset"
          :placeholder="localize(copy.placeholder, locale)"
          @keydown="onPromptKeydown"
        />
      </div>
    </UiTerminalSurface>
  </div>
</template>
