<script setup lang="ts">
import {
  type PresenceFallback,
  type PresenceVariant,
  presenceFallbacks,
  presenceVariants,
} from '@neoverse-ui/motion';
import {
  presence,
  UiBadge,
  UiButton,
  UiCard,
  UiEmptyState,
  UiIconButton,
  UiPresence,
  UiSegmentedControl,
  UiSurface,
} from '@neoverse-ui/vue';
import { type Component, computed, reactive, ref, watch } from 'vue';
import { formatLocalized, localize, localized, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import LabIcon from '../../features/workspace/LabIcon.vue';
import { vRails } from '../../runtime/scrollbars';
import { MotionPreviewFrame } from './motion-preview-frame';

/** `full` keeps the engine's own geometry; the other two are declared profiles. */
type ProfileSelection = 'full' | PresenceFallback;

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      frame?: Component;
      category?: 'all' | 'helper' | 'component';
      fallback?: ProfileSelection;
      visible?: boolean;
      preset?: PresenceVariant;
      inlineControls?: boolean;
    }
  >(),
  {
    category: 'all',
    fallback: 'full',
    visible: true,
    preset: 'veil',
    inlineControls: true,
  },
);
const presenceCopy = moduleCopy.motion.presence;
const presenceOn = ref(props.visible);
const selectedPreset = ref<PresenceVariant>(props.preset);

const pathCopy = {
  visibility: localized('Enter and exit', '入场与离场'),
  helper: localized('Transition helper', '过渡辅助函数'),
  helperHint: localized(
    'Use presence(variant) with <Transition name="nv"> to animate a conditional element.',
    '在 <Transition name="nv"> 中使用 presence(variant)，为按条件显示的元素添加进出场动效。',
  ),
  adapter: localized('UiPresence', 'UiPresence 组件'),
  adapterHint: localized(
    'Choose a preset for the badge. UiPresence mounts and removes its child for you.',
    '为徽标选择预设。UiPresence 会自动挂载和移除子元素。',
  ),
  foreground: localized('Foreground only', '仅淡入前景'),
  empty: localized('No results', '暂无结果'),
  hint: localized(
    'Fade the icon, message and action without dimming the surface.',
    '仅淡入图标、说明和操作，保持表面不透明。',
  ),
  replay: localized('Replay {name}', '重播 {name}'),
  presetPicker: localized('UiPresence preset', 'UiPresence 预设'),
};

const profile = ref<ProfileSelection>(props.fallback);
watch(
  () => props.fallback,
  (next) => {
    profile.value = next;
  },
);
watch(
  () => props.visible,
  (next) => {
    presenceOn.value = next;
  },
);
watch(
  () => props.preset,
  (next) => {
    selectedPreset.value = next;
    replayCounts[next] = (replayCounts[next] ?? 0) + 1;
    replayCounts[ADAPTER_KEY] = (replayCounts[ADAPTER_KEY] ?? 0) + 1;
  },
);
const profileAttribute = computed(() => (profile.value === 'full' ? undefined : profile.value));
const profileOptions = computed(() => [
  { value: 'full', label: localize(presenceCopy.fallbackFull, props.locale) },
  {
    value: 'no-filter',
    label: localize(presenceCopy.fallbackNoFilter, props.locale),
  },
  {
    value: 'fade-only',
    label: localize(presenceCopy.fallbackFadeOnly, props.locale),
  },
]);

function setProfile(value: string): void {
  const isFallback = (candidate: string): candidate is PresenceFallback =>
    presenceFallbacks.some((fallback) => fallback === candidate);
  if (value === 'full' || isFallback(value)) {
    profile.value = value;
  }
}

/* Replay is per specimen: the counter is bound as the transition key, so only
   that one element remounts and plays its entrance again. A hidden specimen is
   revealed first, because replaying an entrance that is not on screen would
   look like a dead control. */
const ADAPTER_KEY = 'adapter';
const replayCounts = reactive<Record<string, number>>({});

function selectAdapterPreset(variant: PresenceVariant): void {
  selectedPreset.value = variant;
  replay(ADAPTER_KEY);
}

function replay(key: string): void {
  presenceOn.value = true;
  replayCounts[key] = (replayCounts[key] ?? 0) + 1;
}

function replayKey(key: string): number {
  return replayCounts[key] ?? 0;
}

function replayLabel(name: string): string {
  return formatLocalized(pathCopy.replay, props.locale, { name });
}
</script>

<template>
  <component :is="props.frame ?? MotionPreviewFrame">
    <template #action>
      <LabSpecimenHeader
        v-if="!props.frame"
        class="flex-[1_1_16rem]"
        :title="localize(pathCopy.visibility, props.locale)"
        :description="localize(presenceCopy.description, props.locale)"
      />
      <UiButton
        data-motion-presence-toggle
        size="sm"
        variant="secondary"
        @click="presenceOn = !presenceOn"
      >
        {{
          presenceOn
            ? localize(presenceCopy.hide, props.locale)
            : localize(presenceCopy.visible, props.locale)
        }}
      </UiButton>
    </template>

    <UiSurface surface="none" class="playground-specimen-panel grid min-w-0 grid-cols-1 gap-4">
      <!-- The profile rewrites the engine's frame variables. Remounting the grid
           on every switch replays the entrance, so the fallback is something the
           reader watches happen instead of a caption to trust. -->
      <div
        v-if="props.inlineControls"
        class="flex min-w-0 flex-wrap items-center justify-between gap-3"
      >
        <p class="min-w-0 text-caption text-secondary">
          {{ localize(presenceCopy.fallbackHint, props.locale) }}
        </p>
        <div v-rails:horizontal class="playground-scroll-strip min-w-0">
          <UiSegmentedControl
            data-motion-presence-fallback
            :aria-label="localize(presenceCopy.fallbackLabel, props.locale)"
            :options="profileOptions"
            :model-value="profile"
            size="sm"
            surface="auto"
            @update:model-value="setProfile"
          />
        </div>
      </div>

      <div
        :key="profile"
        class="presence-grid grid min-w-0 grid-cols-1 gap-5"
        :data-neoverse-motion-fallback="profileAttribute"
        data-motion-presence-grid
      >
        <!-- Two execution paths of the same presets. They are separate groups
             because a reader compares them by mechanism, not by preset list. -->
        <section
          v-if="props.category !== 'component'"
          class="grid min-w-0 grid-cols-1 gap-3"
          data-motion-presence-path="helper"
        >
          <div class="grid gap-1">
            <h4 class="text-label font-label text-primary">
              {{ localize(pathCopy.helper, props.locale) }}
            </h4>
            <p class="text-caption text-secondary">
              {{ localize(pathCopy.helperHint, props.locale) }}
            </p>
          </div>
          <div class="presence-presets grid min-w-0 gap-3">
            <div v-for="variant in presenceVariants" :key="variant" class="grid min-w-0 gap-1">
              <div class="flex min-w-0 items-center justify-between gap-2">
                <code class="text-code text-secondary">{{ variant }}</code>
                <UiIconButton
                  :data-motion-presence-replay-specimen="variant"
                  :label="replayLabel(variant)"
                  size="sm"
                  surface="none"
                  variant="ghost"
                  @click="replay(variant)"
                >
                  <LabIcon name="replay" />
                </UiIconButton>
              </div>
              <UiCard class="playground-motion-stage presence-presets__stage">
                <Transition :key="replayKey(variant)" appear name="nv">
                  <UiBadge
                    v-if="presenceOn"
                    v-bind="presence(variant)"
                    :data-motion-presence-specimen="variant"
                    size="md"
                    variant="info"
                  >
                    {{ variant }}
                  </UiBadge>
                </Transition>
              </UiCard>
            </div>
          </div>
        </section>

        <section
          v-if="props.category !== 'helper'"
          class="grid min-w-0 grid-cols-1 gap-3"
          :class="props.category === 'all' && 'border-t border-subtle pt-5'"
          data-motion-presence-path="adapter"
        >
          <div class="grid gap-1">
            <h4 class="text-label font-label text-primary">
              {{ localize(pathCopy.adapter, props.locale) }}
            </h4>
            <p class="text-caption text-secondary">
              {{ localize(pathCopy.adapterHint, props.locale) }}
            </p>
          </div>
          <fieldset class="presence-picker m-0 grid min-w-0 gap-2 border-0 p-0">
            <legend class="sr-only">{{ localize(pathCopy.presetPicker, props.locale) }}</legend>
            <UiButton
              v-for="variant in presenceVariants"
              :key="variant"
              size="sm"
              :variant="selectedPreset === variant ? 'primary' : 'secondary'"
              :aria-pressed="selectedPreset === variant"
              @click="selectAdapterPreset(variant)"
            >
              {{ variant }}
            </UiButton>
          </fieldset>
          <div class="playground-preview-columns">
            <div class="grid min-w-0 grid-rows-[auto_1fr] gap-2 self-stretch">
              <div class="flex min-w-0 items-center justify-between gap-2">
                <code class="min-w-0 text-code text-secondary">
                  variant="{{ selectedPreset }}"
                </code>
                <UiIconButton
                  :data-motion-presence-replay-specimen="ADAPTER_KEY"
                  :label="replayLabel('UiPresence')"
                  size="sm"
                  surface="none"
                  variant="ghost"
                  @click="replay(ADAPTER_KEY)"
                >
                  <LabIcon name="replay" />
                </UiIconButton>
              </div>
              <UiCard class="playground-motion-stage">
                <UiPresence
                  :key="replayKey(ADAPTER_KEY)"
                  :show="presenceOn"
                  data-motion-presence-adapter="vue"
                  :variant="selectedPreset"
                >
                  <UiBadge size="md" variant="info">UiPresence</UiBadge>
                </UiPresence>
              </UiCard>
            </div>
            <div class="grid min-w-0 grid-rows-[auto_1fr] gap-2 self-stretch">
              <div class="flex min-h-7 flex-wrap items-center gap-2">
                <span class="text-label-sm font-label">
                  {{ localize(pathCopy.foreground, props.locale) }}
                </span>
                <code class="text-code text-secondary">contentReveal</code>
              </div>
              <UiPresence :show="presenceOn" content-reveal data-contract-presence-content>
                <UiEmptyState
                  :title="localize(pathCopy.empty, props.locale)"
                  :description="localize(pathCopy.hint, props.locale)"
                >
                  <template #icon><LabIcon name="replay" /></template>
                  <template #action>
                    <UiButton size="sm" variant="secondary" @click="presenceOn = false">
                      {{ localize(presenceCopy.hide, props.locale) }}
                    </UiButton>
                  </template>
                </UiEmptyState>
              </UiPresence>
            </div>
          </div>
        </section>
      </div>
    </UiSurface>
  </component>
</template>

<style scoped>
/* The panel supplies the width. Avoid sizing every ancestor from all the
   nested auto-fit tracks on each presence change in WebKit. */
.presence-grid {
  contain: inline-size;
}

.presence-presets {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
}

.presence-presets__stage {
  min-block-size: var(--neoverse-space-16);
}

.presence-picker {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 6rem), 1fr));
}
</style>
