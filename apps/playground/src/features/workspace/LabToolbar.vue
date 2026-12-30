<script setup lang="ts">
import { surfaceOcclusionProps } from '@neoverse-ui/glass-runtime';
import { defaultMaterial, getSurfaceClass, type Material, materials } from '@neoverse-ui/tokens';
import { UiIconButton, UiSegmentedControl } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { appCopy, type Locale, localize, localized } from '../../content/playground-content';
import type { ThemeMode } from '../../runtime/playground-types';
import {
  languageSegments,
  materialNames,
  materialSegments,
} from '../../runtime/preference-segments';
import { defaultThemeMode, themeModes } from '../../runtime/theme-runtime';
import { themeSegments } from '../../runtime/vue-theme-segments';
import type { LabSpecimen } from '../catalogue/lab-modules';
import FpsIndicator from './FpsIndicator.vue';
import LabIcon from './LabIcon.vue';

const props = defineProps<{
  locale: Locale;
  requestedLocale: Locale;
  theme: ThemeMode;
  material: Material;
  persistent: boolean;
  openPanel: 'explorer' | 'inspector' | null;
  showInspector: boolean;
  showFps: boolean;
  specimen: LabSpecimen | undefined;
  reference?: string | undefined;
}>();
const emit = defineEmits<{
  theme: [value: string, origin: Element | undefined];
  material: [value: string];
  locale: [value: string];
  panel: [panel: 'explorer' | 'inspector', event: MouseEvent];
}>();

const siteHref = computed(
  () => `/?lang=${props.locale}&theme=${props.theme}&material=${props.material}`,
);
const themeOptions = computed(() => themeSegments(themeModes, props.locale));
const languageOptions = computed(() => languageSegments(props.locale));
const materialOptions = computed(() => materialSegments(props.locale));
const toolbarMaterialClasses = getSurfaceClass('auto', 'panel');
const nextMaterial = computed(
  () => materials[(materials.indexOf(props.material) + 1) % materials.length] ?? defaultMaterial,
);
const cycleLabel = localized('Cycle theme', '切换主题');
const cycleMaterialLabel = localized('Cycle material', '切换材质');
const nextMaterialLabel = localized('Next', '下一项');
const materialCycleDescription = computed(
  () =>
    `${localize(cycleMaterialLabel, props.locale)}: ${localize(materialNames[props.material], props.locale)}. ${localize(nextMaterialLabel, props.locale)}: ${localize(materialNames[nextMaterial.value], props.locale)}`,
);
const languageLabel = localized('Switch language', '切换语言');

function cycleTheme(event: MouseEvent): void {
  emit(
    'theme',
    themeModes[(themeModes.indexOf(props.theme) + 1) % themeModes.length] ?? defaultThemeMode,
    event.currentTarget instanceof Element ? event.currentTarget : undefined,
  );
}

function cycleMaterial(): void {
  emit('material', nextMaterial.value);
}
</script>

<template>
  <header
    class="playground-shell__toolbar ui-surface ui-surface-floating"
    v-bind="surfaceOcclusionProps"
    :class="toolbarMaterialClasses"
    data-surface="auto"
    data-neoverse-surface-hover="static"
    data-neoverse-surface-overflow="visible"
  >
    <div class="playground-shell__identity">
      <UiIconButton
        v-if="!persistent"
        data-playground-nav-trigger
        variant="ghost"
        surface="none"
        size="sm"
        :label="localize(appCopy.navigation.open, locale)"
        :aria-expanded="openPanel === 'explorer'"
        aria-controls="design-lab-navigation"
        @click="emit('panel', 'explorer', $event)"
      >
        <LabIcon name="menu" />
      </UiIconButton>
      <a
        data-playground-link
        data-playground-brand-logo
        :href="siteHref"
        class="min-w-0 text-primary"
      >
        <span class="playground-shell__brand-wordmark max-w-full" aria-hidden="true" />
        <span class="sr-only">{{ localize(appCopy.brand, locale) }}</span>
      </a>
      <h1 class="playground-shell__name text-label-sm font-label text-secondary sm:text-label-lg">
        Playground
      </h1>
      <a
        v-if="specimen && specimen.browse !== false"
        data-playground-link
        :href="`${siteHref}${reference ?? `#/view/${specimen.id}`}`"
        class="playground-reference-link"
        >{{
          localize(appCopy.overview.reference, locale)
        }}</a
      >
      <a
        v-else-if="!specimen"
        data-playground-link
        :href="`${siteHref}#/foundations`"
        class="playground-reference-link"
      >
        {{ localized('Design', '设计规范')[locale] }}
      </a>
    </div>
    <div class="playground-shell__toolbar-actions">
      <FpsIndicator v-if="showFps" />
      <UiIconButton
        data-playground-theme-control="cycle"
        class="sm:hidden"
        size="sm"
        variant="ghost"
        surface="none"
        :label="`${localize(cycleLabel, locale)}: ${localize(appCopy.theme.options[theme], locale)}`"
        @click="cycleTheme"
      >
        <LabIcon :name="theme" />
      </UiIconButton>
      <UiIconButton
        class="sm:hidden"
        size="sm"
        variant="ghost"
        surface="none"
        :label="`${localize(languageLabel, locale)}: ${localize(appCopy.language.options[requestedLocale], locale)}`"
        @click="emit('locale', requestedLocale === 'zh' ? 'en' : 'zh')"
      >
        <LabIcon name="globe" />
      </UiIconButton>
      <UiIconButton
        data-playground-material-control="cycle"
        class="sm:hidden"
        size="sm"
        variant="ghost"
        surface="none"
        :label="materialCycleDescription"
        :title="materialCycleDescription"
        @click="cycleMaterial"
      >
        <LabIcon name="material" />
      </UiIconButton>
      <UiSegmentedControl
        size="sm"
        shape="rounded"
        data-playground-theme-control="segments"
        data-neoverse-appearance-chrome
        data-neoverse-layout-handoff="toolbar-theme"
        class="hidden sm:inline-flex"
        :aria-label="localize(appCopy.theme.label, locale)"
        :options="themeOptions"
        :model-value="theme"
        variant="icon"
        @option-select="(value, button) => emit('theme', value, button)"
      />
      <UiSegmentedControl
        size="sm"
        shape="rounded"
        data-playground-material-control="segments"
        data-neoverse-layout-handoff="toolbar-material"
        class="hidden sm:inline-flex"
        :aria-label="localize(appCopy.materialLabel, locale)"
        :options="materialOptions"
        :model-value="material"
        @update:model-value="emit('material', $event)"
      />
      <UiSegmentedControl
        size="sm"
        shape="rounded"
        data-neoverse-layout-handoff="toolbar-language"
        class="hidden sm:inline-flex"
        :aria-label="localize(appCopy.language.label, locale)"
        :options="languageOptions"
        :model-value="requestedLocale"
        variant="language"
        @update:model-value="emit('locale', $event)"
      />
      <UiIconButton
        v-if="!persistent && showInspector"
        data-playground-inspector-trigger
        variant="ghost"
        surface="none"
        size="sm"
        :label="localize(appCopy.inspector.open, locale)"
        :aria-expanded="openPanel === 'inspector'"
        aria-controls="design-lab-inspector"
        @click="emit('panel', 'inspector', $event)"
      >
        <LabIcon name="inspector" />
      </UiIconButton>
    </div>
  </header>
</template>
