<script setup lang="ts">
import { attachEdgeSpringScroll, attachLayoutSizeMotion } from '@neoverse-ui/motion';
import {
  type ButtonSize,
  UiButton,
  UiCard,
  UiControlSurface,
  UiIconButton,
  UiNavigationItem,
  UiSegmentedControl,
  UiSurface,
} from '@neoverse-ui/vue';
import { computed, inject, ref, watch } from 'vue';
import { localize } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { sizeLabel, sizeOptions } from '../../features/specimens/shared';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import LabIcon from '../../features/workspace/LabIcon.vue';
import { appearanceControls } from '../../runtime/playground-appearance';
import { vRails } from '../../runtime/scrollbars';
import { resolveRequestedTheme } from '../../runtime/theme-runtime';
import { motionPlaygroundCopy as copy } from './motion-playground-copy';

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      category?: 'all' | 'theme' | 'width' | 'size' | 'scroll';
      size?: ButtonSize;
    }
  >(),
  {
    category: 'all',
    size: 'sm',
  },
);
const appearance = inject(appearanceControls);
if (!appearance) throw new Error('The Motion specimen requires Playground appearance controls.');
const { setTheme, setLocale } = appearance;

const activeNav = ref('overview');
const widthNavItems = computed(() => [
  { id: 'overview', label: localize(copy.locale.navOverview, props.locale) },
  { id: 'motion', label: localize(copy.locale.navMotion, props.locale) },
  { id: 'components', label: localize(copy.locale.navComponents, props.locale) },
]);

const edgeContent = ref<HTMLElement | null>(null);
watch(edgeContent, (content, _, cleanup) => {
  const scroller = content?.closest<HTMLElement>('[data-motion-edge-scroller]');
  if (scroller && content) cleanup(attachEdgeSpringScroll(scroller, content));
});

const size = ref<ButtonSize>(props.size);
watch(
  () => props.size,
  (next) => {
    size.value = next;
  },
);
const sizes = computed(() =>
  sizeOptions.map(({ value, label }) => ({ value, label: localize(label, props.locale) })),
);

function selectSize(value: string): void {
  const option = sizeOptions.find((option) => option.value === value);
  if (option) size.value = option.value;
}

function cycleSize(): void {
  const index = sizeOptions.findIndex((option) => option.value === size.value);
  size.value = sizeOptions[index + 1]?.value ?? sizeOptions[0].value;
}

const themeActions = ref<HTMLElement | null>(null);
watch(themeActions, (root, _, cleanup) => {
  if (!root) return;
  cleanup(attachLayoutSizeMotion(root, { attributes: ['lang'], rootAttributesOnly: true }));
});

function toggleTheme(event?: MouseEvent): void {
  const trigger = event?.currentTarget;
  const origin = event?.detail
    ? { x: event.clientX, y: event.clientY }
    : trigger instanceof Element
      ? trigger
      : undefined;
  setTheme(resolveRequestedTheme() === 'dark' ? 'light' : 'dark', origin);
}
</script>

<template>
  <UiSurface
    surface="none"
    class="motion-transitions playground-specimen-panel grid w-full min-w-0 max-w-reading-wide"
  >
    <section
      v-if="props.category === 'all' || props.category === 'theme'"
      class="motion-transitions__section"
    >
      <LabSpecimenHeader
        :title="localize(copy.theme.label, locale)"
        :description="localize(copy.theme.description, locale)"
      />
      <div
        ref="themeActions"
        data-motion-theme-actions
        :lang="locale"
        class="flex flex-wrap items-center gap-2"
      >
        <UiButton data-motion-theme-reveal size="sm" @click="toggleTheme($event)">
          {{ localize(copy.theme.reveal, locale) }}
        </UiButton>
        <UiButton data-motion-theme-fade size="sm" variant="secondary" @click="toggleTheme()">
          {{ localize(copy.theme.fade, locale) }}
        </UiButton>
      </div>
    </section>
    <section
      v-if="props.category === 'all' || props.category === 'width'"
      class="motion-transitions__section"
    >
      <LabSpecimenHeader
        :title="localize(copy.locale.label, locale)"
        :description="localize(copy.locale.description, locale)"
      />
      <UiButton
        data-motion-locale
        class="justify-self-start"
        size="sm"
        @click="setLocale(locale === 'zh' ? 'en' : 'zh')"
      >
        {{ localize(copy.locale.action, locale) }}
      </UiButton>
      <div
        data-neoverse-locale-group
        data-motion-width-stage
        class="motion-transitions__preview motion-transitions__width"
      >
        <UiCard
          data-motion-width-target
          class="grid content-center gap-0.5 rounded-control px-3 py-1.5"
        >
          <p class="text-label font-label text-primary">
            {{ localize(copy.locale.brand, locale) }}
          </p>
          <p class="text-caption text-secondary">
            {{ localize(copy.locale.brandSubtitle, locale) }}
          </p>
        </UiCard>
        <UiControlSurface data-motion-width-target>
          <UiNavigationItem
            v-for="item in widthNavItems"
            :key="item.id"
            as="button"
            size="sm"
            :label="item.label"
            :active="activeNav === item.id"
            @click="activeNav = item.id"
          />
        </UiControlSurface>
        <UiCard
          data-motion-width-target
          class="grid content-center gap-0.5 rounded-control px-3 py-1.5"
        >
          <p class="text-caption text-secondary">
            {{ localize(copy.locale.preferenceLabel, locale) }}
          </p>
          <p class="text-label font-label text-primary">
            {{ localize(copy.locale.preferenceValue, locale) }}
          </p>
        </UiCard>
      </div>
    </section>
    <section
      v-if="props.category === 'all' || props.category === 'size'"
      class="motion-transitions__section"
    >
      <LabSpecimenHeader
        :title="localize(copy.size.label, locale)"
        :description="localize(copy.size.description, locale)"
      />
      <div v-rails:horizontal class="playground-scroll-strip min-w-0 justify-self-start">
        <UiSegmentedControl
          data-motion-size-control
          size="sm"
          :aria-label="localize(sizeLabel, locale)"
          :model-value="size"
          :options="sizes"
          @update:model-value="selectSize"
        />
      </div>
      <div class="motion-transitions__preview min-h-12 flex-wrap gap-2">
        <UiButton data-motion-size-sample="text" :size="size" @click="cycleSize">
          {{ localize(copy.size.sample, locale) }}
        </UiButton>
        <UiIconButton
          data-motion-size-sample="icon"
          :size="size"
          :label="localize(copy.size.icon, locale)"
          @click="cycleSize"
        >
          <LabIcon name="spark" />
        </UiIconButton>
      </div>
    </section>
    <section
      v-if="props.category === 'all' || props.category === 'scroll'"
      class="motion-transitions__section"
    >
      <LabSpecimenHeader
        :title="localize(copy.scroll.label, locale)"
        :description="localize(copy.scroll.description, locale)"
      />
      <UiSurface
        as="section"
        surface="none"
        data-motion-edge-scroller
        :aria-label="localize(copy.scroll.label, locale)"
        tabindex="0"
        v-rails:horizontal
        class="col-span-full min-w-0 cursor-grab overflow-x-auto scroll-auto select-none active:cursor-grabbing"
      >
        <div class="w-max min-w-full overflow-clip">
          <ol ref="edgeContent" data-motion-edge-content class="flex gap-2 pb-2">
            <li
              v-for="item in 24"
              :key="item"
              class="ui-surface-well w-20 shrink-0 rounded-control py-3 text-center text-label font-label"
            >
              {{ item }}
            </li>
          </ol>
        </div>
      </UiSurface>
    </section>
  </UiSurface>
</template>

<style scoped>
.motion-transitions {
  container-type: inline-size;
  grid-template-columns: minmax(0, 1fr);
}

.motion-transitions__section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: var(--neoverse-space-3);
}

.motion-transitions__section + .motion-transitions__section {
  margin-block-start: var(--neoverse-space-5);
  border-block-start: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-subtle);
  padding-block-start: var(--neoverse-space-5);
}

.motion-transitions__preview {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  min-inline-size: 0;
}

.motion-transitions__width {
  flex-direction: column;
  align-items: flex-start;
  gap: var(--neoverse-space-3);
}

@container (min-width: 31rem) {
  .motion-transitions__width {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
  }
}

@container (min-width: 38rem) {
  .motion-transitions__section {
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--neoverse-space-5);
  }
}
</style>
