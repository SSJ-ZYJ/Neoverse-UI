<script setup lang="ts">
import {
  useDockSelection as bindDockSelection,
  UiButton,
  UiDock,
  UiNavigationItem,
  UiSegmentedControl,
} from '@neoverse-ui/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { type Locale, localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import LabIcon from '../../features/workspace/LabIcon.vue';
import { vRails } from '../../runtime/scrollbars';
import MaterialBackdrop from '../materials/MaterialBackdrop.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.dock;
const activeNavigationId = ref('home');
const showProfile = ref(false);
const language = ref<Locale>(props.locale);

watch(
  () => props.locale,
  (next) => {
    language.value = next;
  },
);

const { selected, navigate } = bindDockSelection(activeNavigationId);

function openDestination(id: string) {
  return navigate(id, () => {
    activeNavigationId.value = id;
    return nextTick();
  });
}

const navigationItems = computed(
  () =>
    [
      { id: 'home', label: localize(copy.items.home, language.value), icon: 'home' },
      { id: 'projects', label: localize(copy.items.projects, language.value), icon: 'folder' },
      { id: 'focus', label: localize(copy.items.focus, language.value), icon: 'target' },
      { id: 'activity', label: localize(copy.items.activity, language.value), icon: 'activity' },
    ] as const,
);

const languageOptions = computed(() => [
  { value: 'en', label: 'EN', ariaLabel: props.locale === 'zh' ? '英语' : 'English' },
  {
    value: 'zh',
    label: '中',
    ariaLabel: props.locale === 'zh' ? '简体中文' : 'Simplified Chinese',
  },
]);

const stackedItems = computed(() => {
  const profile = {
    id: 'profile',
    label: localize(copy.items.profile, language.value),
    icon: 'users',
  } as const;
  return showProfile.value ? [...navigationItems.value, profile] : navigationItems.value;
});

function setLanguage(value: string): void {
  if (value === 'en' || value === 'zh') language.value = value;
}
</script>

<template>
  <div id="dock-component" class="grid min-w-0 gap-5">
    <MaterialBackdrop>
      <div class="grid gap-6">
        <section class="grid gap-3" data-dock-specimen="standard">
          <LabSpecimenHeader
            :title="localize(copy.states.standard.label, props.locale)"
            :description="localize(copy.states.standard.hint, props.locale)"
          />
          <div v-rails:horizontal class="playground-dock-preview" data-dock-preview>
            <div class="playground-dock-preview__content">
              <UiDock
                scale="md"
                :width-motion-key="language"
                data-motion-width-stage
                :aria-label="localize(copy.ariaLabel, props.locale)"
              >
                <UiNavigationItem
                  v-for="item in navigationItems"
                  :key="item.id"
                  href="#dock-component"
                  :label="item.label"
                  :active="selected === item.id"
                  surface="none"
                  @click.prevent="openDestination(item.id)"
                >
                  <template #icon><LabIcon :name="item.icon" /></template>
                </UiNavigationItem>
                <template #trailing>
                  <UiSegmentedControl
                    :model-value="language"
                    surface="none"
                    :aria-label="localize(copy.languageLabel, props.locale)"
                    :options="languageOptions"
                    @update:model-value="setLanguage"
                  />
                </template>
              </UiDock>
            </div>
          </div>
        </section>

        <section class="grid gap-3" data-dock-specimen="compact">
          <LabSpecimenHeader
            :title="localize(copy.states.compact.label, props.locale)"
            :description="localize(copy.states.compact.hint, props.locale)"
          />
          <div v-rails:horizontal class="playground-dock-preview" data-dock-preview>
            <div class="playground-dock-preview__content">
              <UiDock compact scale="md" :aria-label="localize(copy.ariaLabel, props.locale)">
                <UiNavigationItem
                  v-for="item in navigationItems"
                  :key="item.id"
                  href="#dock-component"
                  :label="item.label"
                  :active="selected === item.id"
                  compact
                  surface="none"
                  @click.prevent="openDestination(item.id)"
                >
                  <template #icon><LabIcon :name="item.icon" /></template>
                </UiNavigationItem>
                <template #trailing>
                  <UiSegmentedControl
                    :model-value="language"
                    surface="none"
                    :aria-label="localize(copy.languageLabel, props.locale)"
                    :options="languageOptions"
                    @update:model-value="setLanguage"
                  />
                </template>
              </UiDock>
            </div>
          </div>
        </section>
        <section class="grid min-w-0 gap-3" data-dock-specimen="stacked">
          <LabSpecimenHeader
            :title="localize(copy.states.stacked.label, props.locale)"
            :description="localize(copy.states.stacked.hint, props.locale)"
          />
          <div class="playground-dock-preview justify-items-center" data-dock-preview>
            <UiDock
              layout="stacked"
              shape="pill"
              :aria-label="localize(copy.states.stacked.label, props.locale)"
            >
              <UiNavigationItem
                v-for="item in stackedItems"
                :key="item.id"
                :href="`#dock-${item.id}`"
                :label="item.label"
                :active="selected === item.id"
                draggable="false"
                @click.prevent="openDestination(item.id)"
              >
                <template #icon><LabIcon :name="item.icon" /></template>
              </UiNavigationItem>
            </UiDock>
          </div>
          <UiButton
            class="justify-self-center"
            size="sm"
            variant="ghost"
            data-dock-profile-toggle
            :aria-pressed="showProfile"
            @click="showProfile = !showProfile"
          >
            {{ localize(copy.items.profile, props.locale) }}
          </UiButton>
        </section>
      </div>
    </MaterialBackdrop>
  </div>
</template>
