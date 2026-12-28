<script setup lang="ts">
import { UiCheckbox, UiStack } from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { localize, localized, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import {
  type ControlClusterMode,
  controlClusterPresets,
  type ProjectCardConfiguration,
} from './composition-settings';
import ControlCluster from './scenes/ControlCluster.vue';
import ProjectCard from './scenes/ProjectCard.vue';

const props = defineProps<LabModuleProps>();
const controls = { ...controlClusterPresets[0].props, showStatus: false };
const mode = ref<ControlClusterMode>(controlClusterPresets[0].state.mode);
const lists = ref({
  focus: [
    { label: localized('Build the workspace layout', '搭建工作区布局'), done: true },
    { label: localized('Add keyboard navigation', '接入键盘导航'), done: true },
    { label: localized('Write the material guide', '编写材质指南'), done: false },
    { label: localized('Prepare release notes', '整理发布说明'), done: false },
  ],
  review: [
    { label: localized('Check desktop spacing', '检查桌面端间距'), done: true },
    { label: localized('Verify touch targets', '检查触控热区'), done: false },
    { label: localized('Compare light and dark themes', '对照浅色与深色主题'), done: false },
  ],
  archive: [
    { label: localized('Ship the color palette', '发布配色方案'), done: true },
    { label: localized('Publish the type scale', '发布字号规范'), done: true },
  ],
});
const tasks = computed(() => lists.value[mode.value]);
const completed = computed(() => tasks.value.reduce((count, task) => count + Number(task.done), 0));
const project = computed<ProjectCardConfiguration>(() => ({
  content: 'detailed',
  surface: 'auto',
  progress: Math.round((completed.value / tasks.value.length) * 100),
  status:
    completed.value === tasks.value.length
      ? 'completed'
      : mode.value === 'review'
        ? 'needs-review'
        : 'in-progress',
}));
</script>

<template>
  <UiStack :gap="4" data-composition-mode="standard">
    <ControlCluster v-model="mode" :configuration="controls" :locale="props.locale" />
    <ProjectCard :locale="props.locale" :configuration="project" :archived="mode === 'archive'">
      <UiStack :gap="4" as="section" data-workspace-tasks>
        <div class="flex items-center justify-between gap-3">
          <h4 class="text-label-lg font-label text-primary">
            {{ localize(moduleCopy.composition.scenes.controlCluster.views[mode], props.locale) }}
          </h4>
          <output class="text-body-sm text-secondary tabular-nums"
            >{{ completed }} / {{ tasks.length }}</output
          >
        </div>
        <UiCheckbox
          v-for="task in tasks"
          :key="task.label.en"
          v-model="task.done"
          :disabled="mode === 'archive'"
        >
          {{ localize(task.label, props.locale) }}
        </UiCheckbox>
      </UiStack>
    </ProjectCard>
  </UiStack>
</template>
