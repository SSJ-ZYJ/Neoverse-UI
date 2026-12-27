<script setup lang="ts">
import {
  UiAction,
  UiButton,
  UiControlSurface,
  UiIconButton,
  UiSegmentedControl,
  UiStack,
} from '@neoverse-ui/vue';
import { computed, ref, shallowRef, watch } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import { artwork } from '../artwork';
import {
  type FloatingToolbarMode,
  floatingToolbarMode,
  floatingToolbarPresets,
  type ToolbarConfiguration,
} from '../composition-settings';
import { elementOf, focusAfterRemoval } from '../scene-focus';

const props = withDefaults(
  defineProps<LabModuleProps & { configuration?: Readonly<ToolbarConfiguration> }>(),
  { configuration: () => floatingToolbarPresets[0].props },
);
const mode = defineModel<FloatingToolbarMode>({ default: floatingToolbarPresets[0].state.mode });
const actions = ref<HTMLElement>();
const fallback = ref<{ $el?: unknown }>();
watch(
  () => props.configuration.showActions,
  (visible) => {
    if (!visible)
      focusAfterRemoval(actions.value, elementOf(fallback.value), document.activeElement);
  },
);
const copy = moduleCopy.composition.scenes.floatingToolbar;
const options = computed(() =>
  floatingToolbarMode.options.map(({ value, label }) => ({
    value,
    label: localize(label, props.locale),
  })),
);
const recent = shallowRef<(typeof artwork)[number][]>([artwork[0]]);
const saved = ref(new Set<string>());
const work = computed(() => recent.value[0] ?? artwork[0]);
const index = computed(() => artwork.indexOf(work.value));

function browse(position: number) {
  const next = artwork[(position + artwork.length) % artwork.length];
  if (!next || next.id === work.value.id) return;
  recent.value = [next, ...recent.value.filter((item) => item.id !== next.id)];
}

function toggleBookmark() {
  const id = work.value.id;
  if (saved.value.has(id)) saved.value.delete(id);
  else saved.value.add(id);
}
</script>

<template>
  <UiStack :gap="3">
    <figure class="relative min-w-0">
      <img
        class="aspect-video w-full rounded-card object-cover"
        :src="work.src"
        :alt="localize(work.summary, props.locale)"
      >
      <UiControlSurface
        :surface="props.configuration.surface"
        class="playground-composition-density relative mx-auto -mt-6 flex w-fit *:flex-wrap *:justify-center"
        :class="props.configuration.compact ? '*:gap-2' : '*:gap-3'"
        :data-compact="props.configuration.compact || undefined"
        data-composition-surface
        as="fieldset"
        :aria-label="localize(copy.modesLabel, props.locale)"
      >
        <div class="flex items-center gap-1">
          <UiIconButton
            variant="ghost"
            size="sm"
            :label="localize(copy.previous, props.locale)"
            @click="browse(index - 1)"
          >
            <LabIcon name="arrow-right" class="rotate-180" />
          </UiIconButton>
          <UiIconButton
            variant="ghost"
            size="sm"
            :label="localize(copy.next, props.locale)"
            @click="browse(index + 1)"
          >
            <LabIcon name="arrow-right" />
          </UiIconButton>
          <UiIconButton
            ref="fallback"
            variant="ghost"
            size="sm"
            :label="localize(copy.bookmark, props.locale)"
            :aria-pressed="saved.has(work.id)"
            @click="toggleBookmark"
          >
            <LabIcon :name="saved.has(work.id) ? 'check' : 'bookmark'" />
          </UiIconButton>
        </div>
        <UiSegmentedControl
          v-model="mode"
          surface="none"
          :aria-label="localize(copy.modesLabel, props.locale)"
          :options="options"
        />
        <div
          v-if="props.configuration.showActions"
          ref="actions"
          class="flex items-center gap-2"
          data-specimen-extra-actions
        >
          <UiButton variant="ghost" size="sm" @click="browse(0)">{{
            localize(copy.first, props.locale)
          }}</UiButton>
          <UiAction size="sm" :href="work.src" :download="`${work.id}.svg`">{{
            localize(copy.download, props.locale)
          }}</UiAction>
        </div>
      </UiControlSurface>
      <figcaption
        class="flex flex-wrap items-baseline justify-between gap-2 pt-3 text-body-sm text-secondary"
        aria-live="polite"
      >
        <span class="text-label-lg font-label text-primary">{{
          localize(work.title, props.locale)
        }}</span>
        <span class="tabular-nums">{{ index + 1 }} / {{ artwork.length }}</span>
      </figcaption>
    </figure>
    <p v-if="mode === 'inspect'" class="text-body-sm text-secondary" data-artwork-description>
      {{ localize(work.summary, props.locale) }}
    </p>
    <div v-if="mode === 'history'" class="flex flex-wrap items-center gap-2">
      <span class="text-caption text-secondary">{{ localize(copy.recent, props.locale) }}</span>
      <UiButton
        v-for="item in recent"
        :key="item.id"
        variant="ghost"
        size="sm"
        @click="browse(artwork.indexOf(item))"
      >
        {{ localize(item.title, props.locale) }}
      </UiButton>
    </div>
  </UiStack>
</template>
