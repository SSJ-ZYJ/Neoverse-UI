<script setup lang="ts">
import {
  type FileUploadItem,
  UiAction,
  UiButton,
  UiCard,
  UiDisclosure,
  UiField,
  UiFileUpload,
  UiGrid,
  UiNotice,
  UiSegmentedControl,
  UiSelect,
  UiSlider,
  UiStack,
  UiSwitch,
} from '@neoverse-ui/vue';
import { computed, ref, watch } from 'vue';
import { isLocale, type Locale } from '../../../content/locale';

const props = defineProps<{ locale: Locale }>();

function defaults() {
  return {
    density: 'compact' as 'compact' | 'comfortable',
    language: 'system' as Locale | 'system',
    reducedMotion: false,
    budgetAlerts: true,
    budgetWindow: [20, 75] as [number, number],
  };
}

const settings = ref(defaults());
const files = ref<FileUploadItem[]>([]);
const imported = ref<'valid' | 'invalid'>();
const locale = computed(() =>
  settings.value.language === 'system' ? props.locale : settings.value.language,
);
const spacing = computed(
  () =>
    ({
      gap: settings.value.density === 'compact' ? 4 : 6,
      'data-density': settings.value.reducedMotion ? undefined : settings.value.density,
    }) as const,
);
const download = computed(
  () =>
    `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(settings.value, null, 2))}`,
);
const copy = computed(() =>
  locale.value === 'zh'
    ? {
        appearance: '外观',
        density: '内容间距',
        compact: '紧凑',
        comfortable: '宽松',
        language: '预览语言',
        system: '跟随实验室',
        behavior: '提醒与动效',
        alerts: '启用预算提醒',
        motion: '减少间距切换动效',
        range: '预算提醒区间（%）',
        start: '下限',
        end: '上限',
        advanced: '从文件恢复设置',
        importLabel: '选择导出的 JSON 配置',
        importDesc: '选择后立即应用到本页，文件不能超过 512 KB。',
        browse: '选择文件',
        remove: '移除',
        save: '导出配置',
        reset: '恢复默认',
        valid: '已导入配置。',
        invalid: '配置无效。请选择本页导出的 JSON 文件，原设置未更改。',
      }
    : {
        appearance: 'Appearance',
        density: 'Content spacing',
        compact: 'Compact',
        comfortable: 'Comfortable',
        language: 'Preview language',
        system: 'Match the lab',
        behavior: 'Alerts and motion',
        alerts: 'Enable budget alerts',
        motion: 'Reduce spacing animations',
        range: 'Budget alert range (%)',
        start: 'Minimum',
        end: 'Maximum',
        advanced: 'Restore settings from a file',
        importLabel: 'Choose an exported JSON file',
        importDesc: 'Applies to this page immediately. Maximum size: 512 KB.',
        browse: 'Choose file',
        remove: 'Remove',
        save: 'Export settings',
        reset: 'Restore defaults',
        valid: 'Settings imported.',
        invalid: 'Use a JSON file exported from this page. Your settings have not changed.',
      },
);
const densities = computed(() => [
  { value: 'compact', label: copy.value.compact },
  { value: 'comfortable', label: copy.value.comfortable },
]);
const languages = computed(() => [
  { value: 'system', label: copy.value.system },
  { value: 'en', label: 'English' },
  { value: 'zh', label: '简体中文' },
]);

function parseSettings(text: string): ReturnType<typeof defaults> | undefined {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') return;
  const { density, language, reducedMotion, budgetAlerts, budgetWindow } = value as Record<
    string,
    unknown
  >;
  if (
    (density !== 'compact' && density !== 'comfortable') ||
    (language !== 'system' && !isLocale(language)) ||
    typeof reducedMotion !== 'boolean' ||
    typeof budgetAlerts !== 'boolean' ||
    !Array.isArray(budgetWindow) ||
    budgetWindow.length !== 2 ||
    !budgetWindow.every(
      (point) => typeof point === 'number' && point >= 0 && point <= 100 && point % 5 === 0,
    ) ||
    budgetWindow[0] > budgetWindow[1]
  )
    return;
  return {
    density,
    language,
    reducedMotion,
    budgetAlerts,
    budgetWindow: [budgetWindow[0], budgetWindow[1]],
  };
}

watch(files, async ([item], _previous, onCleanup) => {
  imported.value = undefined;
  if (!item?.file) return;
  let current = true;
  onCleanup(() => {
    current = false;
  });
  try {
    const next = parseSettings(await item.file.text());
    if (!current) return;
    if (next) settings.value = next;
    imported.value = next ? 'valid' : 'invalid';
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof DOMException)) throw error;
    if (current) imported.value = 'invalid';
  }
});

function reset() {
  files.value = [];
  settings.value = defaults();
}
</script>

<template>
  <UiStack v-bind="spacing" :lang="locale" data-composition-scene="settings-panel">
    <UiCard :data-neoverse-size-motion="settings.reducedMotion ? undefined : ''">
      <UiGrid min-column-width="18rem" v-bind="spacing">
        <UiStack v-bind="spacing" data-settings-card="appearance">
          <h3 class="text-subtitle font-heading text-primary">{{ copy.appearance }}</h3>
          <UiField :label="copy.density">
            <UiSegmentedControl
              v-model="settings.density"
              :options="densities"
              :aria-label="copy.density"
            />
          </UiField>
          <UiField :label="copy.language">
            <UiSelect
              v-model="settings.language"
              :options="languages"
              :aria-label="copy.language"
            />
          </UiField>
        </UiStack>
        <UiStack v-bind="spacing" data-settings-card="behavior">
          <h3 class="text-subtitle font-heading text-primary">{{ copy.behavior }}</h3>
          <UiSwitch v-model="settings.budgetAlerts">{{ copy.alerts }}</UiSwitch>
          <UiSlider
            v-model="settings.budgetWindow"
            :min="0"
            :max="100"
            :step="5"
            :disabled="!settings.budgetAlerts"
            show-value
            :label="copy.range"
            :range-start-label="copy.start"
            :range-end-label="copy.end"
          />
          <UiSwitch v-model="settings.reducedMotion">{{ copy.motion }}</UiSwitch>
        </UiStack>
      </UiGrid>
    </UiCard>
    <UiDisclosure :summary="copy.advanced">
      <UiStack :gap="3">
        <UiFileUpload
          v-model="files"
          accept=".json,application/json"
          :max-size="512 * 1024"
          :max-files="1"
          :label="copy.importLabel"
          :description="copy.importDesc"
          :button-label="copy.browse"
          :remove-label="copy.remove"
          @reject="imported = undefined"
        />
        <UiNotice
          v-if="imported"
          :variant="imported === 'valid' ? 'success' : 'danger'"
          role="status"
        >
          {{ copy[imported] }}
        </UiNotice>
      </UiStack>
    </UiDisclosure>
    <div class="flex flex-wrap items-center justify-end gap-4 px-2">
      <UiButton variant="ghost" @click="reset">{{ copy.reset }}</UiButton>
      <UiAction variant="primary" :href="download" download="atlas.json">{{ copy.save }}</UiAction>
    </div>
  </UiStack>
</template>
