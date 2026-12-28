<script setup lang="ts">
import {
  UiButton,
  UiControlSurface,
  UiIconButton,
  UiSegmentedControl,
  UiStack,
  UiTextarea,
} from '@neoverse-ui/vue';
import { computed, ref, watch } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import {
  type DocsToolbarMode,
  docsToolbarMode,
  docsToolbarPresets,
  type ToolbarConfiguration,
} from '../composition-settings';
import { elementOf, focusAfterRemoval } from '../scene-focus';

const props = withDefaults(
  defineProps<LabModuleProps & { configuration?: Readonly<ToolbarConfiguration> }>(),
  { configuration: () => docsToolbarPresets[0].props },
);
const mode = defineModel<DocsToolbarMode>({ default: docsToolbarPresets[0].state.mode });
const copyLink = ref<{ $el?: unknown }>();
const fallback = ref<{ $el?: unknown }>();
watch(
  () => props.configuration.showActions,
  (visible) => {
    if (!visible)
      focusAfterRemoval(
        elementOf(copyLink.value),
        elementOf(fallback.value),
        document.activeElement,
      );
  },
);
const copy = moduleCopy.composition.scenes.docsToolbar;
const article = moduleCopy.composition.scenes.docsArticleHeader;
const options = computed(() =>
  docsToolbarMode.options.map(({ value, label }) => ({
    value,
    label: localize(label, props.locale),
  })),
);
const saved = ref({ ...article.summary });
const draft = ref({ ...article.summary });
const notice = ref<'copied' | 'copyFailed' | 'saved'>();
const dirty = computed(() => draft.value[props.locale] !== saved.value[props.locale]);
watch([mode, () => draft.value[props.locale], () => props.locale], () => {
  notice.value = undefined;
});

function save() {
  saved.value[props.locale] = draft.value[props.locale];
  notice.value = 'saved';
}

async function copyAddress() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    notice.value = 'copied';
  } catch {
    notice.value = 'copyFailed';
  }
}
</script>

<template>
  <UiStack :gap="5">
    <UiControlSurface
      :surface="props.configuration.surface"
      class="playground-composition-density w-full *:flex-wrap *:justify-between"
      :class="props.configuration.compact ? '*:gap-2' : '*:gap-3'"
      :data-compact="props.configuration.compact || undefined"
      data-composition-surface
      as="fieldset"
      :aria-label="localize(copy.modesLabel, props.locale)"
    >
      <UiSegmentedControl
        v-model="mode"
        surface="none"
        :aria-label="localize(copy.modesLabel, props.locale)"
        :options="options"
      />
      <div class="flex items-center gap-2">
        <UiButton
          v-if="props.configuration.showActions"
          ref="copyLink"
          variant="ghost"
          size="sm"
          data-specimen-extra-actions
          @click="copyAddress"
        >
          {{ localize(copy.copyLink, props.locale) }}
        </UiButton>
        <UiIconButton
          ref="fallback"
          :variant="dirty ? 'primary' : 'ghost'"
          size="sm"
          :label="localize(copy.save, props.locale)"
          @click="save"
        >
          <LabIcon name="check" />
        </UiIconButton>
      </div>
    </UiControlSurface>
    <UiStack :gap="3" as="article">
      <h3 class="text-title-lg font-title text-primary">
        {{ localize(article.title, props.locale) }}
      </h3>
      <UiTextarea
        v-if="mode === 'edit'"
        v-model="draft[props.locale]"
        :rows="4"
        :aria-label="localize(copy.introduction, props.locale)"
      />
      <p v-else class="whitespace-pre-line text-body text-secondary" data-docs-introduction>
        {{ mode === 'preview' ? draft[props.locale] : saved[props.locale] }}
      </p>
      <output class="text-body-sm text-secondary">
        {{
          notice
            ? localize(copy[notice], props.locale)
            : dirty
              ? localize(copy.unsaved, props.locale)
              : ''
        }}
      </output>
    </UiStack>
  </UiStack>
</template>
