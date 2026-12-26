<script setup lang="ts">
import {
  type FileUploadItem,
  UiButton,
  UiCard,
  UiCollapse,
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
import { computed, ref } from 'vue';
import type { Locale } from '../../../content/playground-content';

const props = defineProps<{ locale: Locale }>();

const density = ref<'compact' | 'comfortable'>('compact');
const reducedMotionPreview = ref(false);
const spacing = computed(
  () =>
    ({
      gap: density.value === 'compact' ? 4 : 6,
      'data-density': reducedMotionPreview.value ? undefined : density.value,
    }) as const,
);
const autoSave = ref(true);
const language = ref('en');
const budgetWindow = ref<[number, number]>([20, 75]);
const configFiles = ref<FileUploadItem[]>([]);
const saved = ref(false);

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        appearanceTitle: '外观与密度',
        densityLabel: '控件密度',
        densities: [
          { value: 'compact', label: '紧凑' },
          { value: 'comfortable', label: '宽松' },
        ] as const,
        languageLabel: '界面语言',
        languages: [
          { value: 'en', label: 'English' },
          { value: 'zh', label: '简体中文' },
        ] as const,
        behaviorTitle: '行为与阈值',
        autoSave: '编辑后自动保存本地草稿',
        reducedMotion: '优先静态切换（减少动效）',
        rangeLabel: '预算告警区间 (%)',
        advancedSummary: '高级配置导入',
        importLabel: '导入 JSON 配置文件',
        importDesc: '仅在本地校验 .json 格式与体积。',
        save: '应用设置',
        reset: '恢复默认',
        savedNotice: '配置已应用到本地预览状态。',
      }
    : {
        appearanceTitle: 'Appearance & density',
        densityLabel: 'Control density',
        densities: [
          { value: 'compact', label: 'Compact' },
          { value: 'comfortable', label: 'Comfortable' },
        ] as const,
        languageLabel: 'Interface language',
        languages: [
          { value: 'en', label: 'English' },
          { value: 'zh', label: 'Simplified Chinese' },
        ] as const,
        behaviorTitle: 'Behavior & thresholds',
        autoSave: 'Auto-save local drafts on change',
        reducedMotion: 'Prefer static transitions (reduced motion)',
        rangeLabel: 'Budget warning window (%)',
        advancedSummary: 'Advanced configuration import',
        importLabel: 'Import JSON configuration',
        importDesc: 'Validates .json type and file size locally.',
        save: 'Apply settings',
        reset: 'Restore defaults',
        savedNotice: 'Settings applied to the local preview state.',
      },
);

function resetSettings(): void {
  density.value = 'compact';
  reducedMotionPreview.value = false;
  autoSave.value = true;
  language.value = 'en';
  budgetWindow.value = [20, 75];
  configFiles.value = [];
  saved.value = false;
}
</script>

<template>
  <UiStack v-bind="spacing" data-composition-scene="settings-panel">
    <UiGrid :columns="{ base: 1, lg: 2 }" v-bind="spacing" align="stretch">
      <UiCard
        class="h-full"
        data-settings-card="appearance"
        :data-neoverse-size-motion="reducedMotionPreview ? undefined : ''"
      >
        <UiStack v-bind="spacing">
          <h4 class="text-subtitle font-heading text-primary">{{ copy.appearanceTitle }}</h4>
          <UiField :label="copy.densityLabel">
            <UiSegmentedControl
              v-model="density"
              :options="copy.densities"
              :aria-label="copy.densityLabel"
            />
          </UiField>
          <UiField :label="copy.languageLabel">
            <UiSelect
              v-model="language"
              :options="copy.languages"
              :aria-label="copy.languageLabel"
            />
          </UiField>
        </UiStack>
      </UiCard>

      <UiCard
        class="h-full"
        data-settings-card="behavior"
        :data-neoverse-size-motion="reducedMotionPreview ? undefined : ''"
      >
        <UiStack v-bind="spacing">
          <h4 class="text-subtitle font-heading text-primary">{{ copy.behaviorTitle }}</h4>
          <UiSwitch v-model="autoSave">{{ copy.autoSave }}</UiSwitch>
          <UiSwitch v-model="reducedMotionPreview">{{ copy.reducedMotion }}</UiSwitch>
          <UiSlider
            v-model="budgetWindow"
            :min="0"
            :max="100"
            :step="5"
            show-value
            :label="copy.rangeLabel"
            :aria-label="copy.rangeLabel"
          />
        </UiStack>
      </UiCard>
    </UiGrid>

    <UiDisclosure :summary="copy.advancedSummary">
      <UiFileUpload
        v-model="configFiles"
        accept=".json,application/json"
        :max-size="512 * 1024"
        :max-files="1"
        :label="copy.importLabel"
        :description="copy.importDesc"
      />
    </UiDisclosure>

    <div>
      <UiCollapse :open="saved" :animate="!reducedMotionPreview">
        <div class="pb-4">
          <UiNotice variant="success" role="status">{{ copy.savedNotice }}</UiNotice>
        </div>
      </UiCollapse>
      <UiStack direction="row" :gap="2" justify="end">
        <UiButton variant="ghost" @click="resetSettings">{{ copy.reset }}</UiButton>
        <UiButton variant="primary" @click="saved = true">{{ copy.save }}</UiButton>
      </UiStack>
    </div>
  </UiStack>
</template>
