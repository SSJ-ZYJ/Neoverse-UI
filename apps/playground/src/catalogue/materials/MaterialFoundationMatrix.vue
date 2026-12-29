<script setup lang="ts">
import { getSurfaceClass, type Material } from '@neoverse-ui/tokens';
import {
  UiBadge,
  UiButton,
  UiCard,
  UiCheckbox,
  UiControlSurface,
  UiInput,
  UiNotice,
  UiSegmentedControl,
  UiSkeleton,
  UiSurface,
  UiSwitch,
  UiTable,
  UiTabs,
  UiTooltipSurface,
} from '@neoverse-ui/vue';
import { computed, reactive, ref } from 'vue';
import { frameView } from '../../app/frame-state';
import { type Locale, localize, localized } from '../../content/playground-content';
import { comparisonMaterials, materialNames } from '../../runtime/preference-segments';
import { vRails } from '../../runtime/scrollbars';
import MaterialTabsNesting from './MaterialTabsNesting.vue';

type FoundationScene = 'roles' | 'backdrops' | 'nesting' | 'states';

const props = defineProps<{ locale: Locale }>();
const orderedMaterials = comparisonMaterials;
const overlaySurface = getSurfaceClass('auto', 'overlay');
const backdropKinds = ['solid', 'texture', 'image', 'text', 'animated'] as const;
const activeScene = ref<FoundationScene>('roles');

const sceneTabs = [
  { value: 'roles' as const, label: localized('Surface roles', '表面角色与圆角') },
  { value: 'backdrops' as const, label: localized('Backdrop stress', '多背景压力') },
  { value: 'nesting' as const, label: localized('Nesting matrix', '嵌套矩阵') },
  { value: 'states' as const, label: localized('States & scroll', '交互状态与滚动') },
] as const;

const sceneOptions = computed(() =>
  sceneTabs.map((tab) => ({
    value: tab.value,
    label: localize(tab.label, props.locale),
  })),
);

function selectScene(value: string): void {
  if (value === 'roles' || value === 'backdrops' || value === 'nesting' || value === 'states') {
    activeScene.value = value;
  }
}

const copy = {
  rolesTitle: localized('Surface roles, geometry & elevation', '表面角色、圆角与空间层级'),
  backdropsTitle: localized(
    'Backdrop stress scenes (solid, texture, artwork, text, motion)',
    '多背景压力场景（纯色、纹理、图像、高对比文字、动态背景）',
  ),
  nestingTitle: localized(
    'Same-material & 3×3 mixed-material nesting matrix',
    '同材质深度嵌套与 3×3 混合材质嵌套矩阵',
  ),
  statesTitle: localized(
    'Interactive states, scroll clipping & overlay layers',
    '交互状态、滚动裁剪与浮层稳定性',
  ),
  backdrops: {
    solid: localized('Solid canvas', '纯色画布'),
    texture: localized('Complex geometric texture', '复杂几何纹理'),
    image: localized('High-contrast artwork', '高对比度插画图像'),
    text: localized('Editorial text underlay', '高对比度底层文字'),
    animated: localized('Animated color field', '动态渐变背景'),
  },
  body: localized(
    'Legible body copy and hierarchy across changing backdrops.',
    '在不同背景下保持清晰可读的正文与空间层次。',
  ),
  action: localized('Inspect', '查看'),
  nestedCard: localized('Nested panel', '嵌套面板'),
  nestedInput: localized('Nested field', '嵌套输入框'),
  floatingOverlay: localized('Floating overlay plane', '独立浮层平面'),
  tooltip: localized('Compact overlay', '紧凑浮层'),
  borrowed: localized('Inherited surface', '继承父级表面'),
} as const;

const segmentValue = reactive<Record<Material, string>>({
  solid: 'a',
  frosted: 'a',
  glass: 'a',
});
const switchState = reactive<Record<Material, boolean>>({
  solid: true,
  frosted: true,
  glass: true,
});
const checkState = reactive<Record<Material, boolean>>({
  solid: true,
  frosted: true,
  glass: true,
});
const nestedText = ref('Neoverse v0.5.0');
const segOptions = computed(() => [
  { value: 'a', label: localize(localized('Rest', '静息'), props.locale) },
  { value: 'b', label: localize(localized('Active', '激活'), props.locale) },
]);
</script>

<template>
  <div class="grid min-w-0 gap-6" data-foundation-matrix>
    <div v-if="!frameView" v-rails:horizontal class="playground-scroll-strip">
      <UiSegmentedControl
        data-foundation-scene-tabs
        size="sm"
        surface="auto"
        :aria-label="localize(localized('Material matrix scene', '材质基础场景'), props.locale)"
        :model-value="activeScene"
        :options="sceneOptions"
        @update:model-value="selectScene"
      />
    </div>

    <!-- 1. All 7 Surface Roles + Geometry / Radii -->
    <section
      v-if="frameView || activeScene === 'roles'"
      class="grid min-w-0 gap-3"
      data-foundation-scene="roles"
    >
      <h4 class="text-subtitle font-heading text-primary">
        {{ localize(copy.rolesTitle, props.locale) }}
      </h4>
      <div class="playground-foundation-grid">
        <div
          v-for="material in orderedMaterials"
          :key="material"
          :data-neoverse-material="material"
          :data-foundation-column="material"
          class="playground-core-material grid min-w-0 content-start gap-3 rounded-card p-4"
        >
          <p class="text-label font-label text-primary">
            {{ localize(materialNames[material], props.locale) }}
          </p>
          <UiCard class="grid gap-3 rounded-panel" data-foundation-role="panel">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-label-sm font-label text-primary">panel · rounded-panel</span>
              <UiBadge variant="info" data-foundation-role="badge">Info</UiBadge>
            </div>
            <UiControlSurface
              class="flex-wrap"
              data-foundation-role="group"
              aria-label="Role controls"
            >
              <UiButton size="sm" variant="primary" data-foundation-role="control-primary"
                >Primary</UiButton
              >
              <UiButton size="sm" variant="secondary" data-foundation-role="control-secondary"
                >Secondary</UiButton
              >
              <UiButton size="sm" variant="ghost" data-foundation-role="control-ghost"
                >Ghost</UiButton
              >
            </UiControlSurface>
            <UiInput v-model="nestedText" aria-label="Role field" data-foundation-role="field" />
            <UiNotice variant="success" data-foundation-role="notice">
              {{ localize(copy.body, props.locale) }}
            </UiNotice>
            <div class="grid gap-2">
              <UiSkeleton variant="text" data-foundation-role="skeleton" />
            </div>
          </UiCard>
          <UiTable striped hoverable data-foundation-role="table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Radius</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>table</td>
                <td>rounded-card</td>
              </tr>
              <tr>
                <td>control</td>
                <td>rounded-control</td>
              </tr>
            </tbody>
          </UiTable>
          <div class="grid gap-2">
            <UiInput
              v-model="nestedText"
              aria-label="Standalone field"
              data-foundation-role="standalone-field"
            />
            <div class="flex flex-wrap items-center gap-2">
              <UiControlSurface
                class="flex-wrap"
                aria-label="Standalone group"
                data-foundation-role="standalone-group"
              >
                <UiButton size="sm" variant="secondary">Group item</UiButton>
              </UiControlSurface>
              <UiButton
                size="sm"
                variant="secondary"
                class="rounded-pill"
                data-foundation-role="standalone-control"
              >
                pill
              </UiButton>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <UiTooltipSurface data-foundation-role="compact-overlay" placement="top">
                {{ localize(copy.tooltip, props.locale) }}
              </UiTooltipSurface>
              <div
                :class="overlaySurface"
                role="dialog"
                aria-label="Overlay role"
                class="rounded-panel px-3 py-2 text-caption text-primary"
                data-foundation-role="overlay"
              >
                overlay
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Five Backdrop Stress Scenes -->
    <section
      v-if="frameView || activeScene === 'backdrops'"
      class="grid min-w-0 gap-3"
      data-foundation-scene="backdrops"
    >
      <h4 class="text-subtitle font-heading text-primary">
        {{ localize(copy.backdropsTitle, props.locale) }}
      </h4>
      <div class="grid min-w-0 gap-4">
        <div
          v-for="backdrop in backdropKinds"
          :key="backdrop"
          :class="[
            'playground-foundation-stage grid gap-3',
            backdrop === 'solid'
              ? 'ui-bg-solid-canvas'
              : `playground-foundation-stage--${backdrop}`,
          ]"
          :data-foundation-backdrop="backdrop"
        >
          <svg
            v-if="backdrop === 'image'"
            class="playground-foundation-artwork"
            viewBox="0 0 800 280"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient :id="`nv-art-base-${backdrop}`" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85" />
                <stop offset="45%" stop-color="#2dd4bf" stop-opacity="0.7" />
                <stop offset="100%" stop-color="#fbbf24" stop-opacity="0.8" />
              </linearGradient>
              <radialGradient :id="`nv-art-sky-${backdrop}`">
                <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.55" />
                <stop offset="100%" stop-color="#60a5fa" stop-opacity="0" />
              </radialGradient>
              <radialGradient :id="`nv-art-rose-${backdrop}`">
                <stop offset="0%" stop-color="#fb7185" stop-opacity="0.5" />
                <stop offset="100%" stop-color="#fb7185" stop-opacity="0" />
              </radialGradient>
              <radialGradient :id="`nv-art-gold-${backdrop}`">
                <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55" />
                <stop offset="100%" stop-color="#fbbf24" stop-opacity="0" />
              </radialGradient>
              <radialGradient :id="`nv-art-mint-${backdrop}`">
                <stop offset="0%" stop-color="#5eead4" stop-opacity="0.5" />
                <stop offset="100%" stop-color="#5eead4" stop-opacity="0" />
              </radialGradient>
              <radialGradient :id="`nv-art-sun-${backdrop}`">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.6" />
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="800" height="280" :fill="`url(#nv-art-base-${backdrop})`" />
            <ellipse cx="170" cy="90" rx="260" ry="170" :fill="`url(#nv-art-sky-${backdrop})`" />
            <ellipse cx="380" cy="210" rx="280" ry="160" :fill="`url(#nv-art-rose-${backdrop})`" />
            <ellipse cx="690" cy="160" rx="260" ry="190" :fill="`url(#nv-art-gold-${backdrop})`" />
            <ellipse cx="480" cy="80" rx="230" ry="120" :fill="`url(#nv-art-mint-${backdrop})`" />
            <ellipse cx="330" cy="70" rx="150" ry="60" :fill="`url(#nv-art-sun-${backdrop})`" />
            <g fill="#ffffff" fill-opacity="0.3">
              <circle cx="110" cy="210" r="14" />
              <circle cx="225" cy="130" r="8" />
              <circle cx="300" cy="240" r="10" />
              <circle cx="455" cy="30" r="12" />
              <circle cx="560" cy="200" r="16" />
              <circle cx="640" cy="70" r="9" />
              <circle cx="720" cy="240" r="12" />
            </g>
            <g fill="#fb7185" fill-opacity="0.28">
              <circle cx="200" cy="60" r="10" />
              <circle cx="350" cy="150" r="18" />
              <circle cx="520" cy="250" r="12" />
            </g>
            <g fill="#fbbf24" fill-opacity="0.35">
              <circle cx="600" cy="140" r="14" />
              <circle cx="760" cy="200" r="18" />
              <circle cx="680" cy="260" r="9" />
            </g>
            <g fill="#93c5fd" fill-opacity="0.3">
              <circle cx="80" cy="120" r="9" />
              <circle cx="150" cy="50" r="7" />
              <circle cx="420" cy="200" r="10" />
            </g>
            <g fill="#5eead4" fill-opacity="0.3">
              <circle cx="500" cy="100" r="11" />
              <circle cx="280" cy="90" r="9" />
            </g>
          </svg>
          <div
            v-if="backdrop === 'text'"
            class="playground-foundation-text-underlay"
            aria-hidden="true"
          >
            NEOVERSE SOLID FROSTED AURORA GLASS CONTRAST LEGIBILITY TYPOGRAPHY 0123456789 NEOVERSE
            SOLID FROSTED AURORA GLASS CONTRAST LEGIBILITY TYPOGRAPHY 0123456789 NEOVERSE SOLID
            FROSTED AURORA GLASS CONTRAST LEGIBILITY TYPOGRAPHY 0123456789 NEOVERSE SOLID FROSTED
            AURORA GLASS CONTRAST LEGIBILITY TYPOGRAPHY 0123456789
          </div>
          <p class="relative z-1 text-caption font-label text-primary">
            {{ localize(copy.backdrops[backdrop], props.locale) }}
          </p>
          <div class="playground-foundation-grid relative z-1">
            <div
              v-for="material in orderedMaterials"
              :key="material"
              :data-neoverse-material="material"
            >
              <UiCard class="grid gap-2" :data-backdrop-card="`${backdrop}-${material}`">
                <div class="flex items-center justify-between gap-2">
                  <strong class="text-label font-label text-primary">
                    {{ localize(materialNames[material], props.locale) }}
                  </strong>
                  <UiBadge variant="warning">{{ backdrop }}</UiBadge>
                </div>
                <p class="text-body-sm text-secondary">{{ localize(copy.body, props.locale) }}</p>
                <div class="flex flex-wrap gap-2">
                  <UiButton size="sm" variant="primary">{{
                    localize(copy.action, props.locale)
                  }}</UiButton>
                  <UiButton size="sm" variant="secondary">Surface</UiButton>
                </div>
              </UiCard>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Same-Material Deep Nesting & 3x3 Mixed-Material Nesting Matrix -->
    <section
      v-if="frameView || activeScene === 'nesting'"
      class="grid min-w-0 gap-4"
      data-foundation-scene="nesting"
    >
      <h4 class="text-subtitle font-heading text-primary">
        {{ localize(copy.nestingTitle, props.locale) }}
      </h4>
      <MaterialTabsNesting :locale="props.locale" />
      <div class="playground-foundation-grid">
        <div
          v-for="material in orderedMaterials"
          :key="`same-${material}`"
          :data-neoverse-material="material"
          :data-same-nesting="material"
          class="playground-core-material grid gap-3 rounded-card p-4"
        >
          <UiCard class="grid gap-3" data-nesting-level="outer-panel">
            <span class="text-label-sm font-label text-primary">
              {{ localize(materialNames[material], props.locale) }}
              → {{ localize(copy.nestedCard, props.locale) }}
            </span>
            <UiCard class="grid gap-2" data-nesting-level="inner-panel">
              <UiControlSurface
                class="flex-wrap"
                data-nesting-level="inner-group"
                aria-label="Nested group"
              >
                <UiButton size="sm" variant="secondary" data-nesting-level="inner-control"
                  >Control</UiButton
                >
                <UiButton size="sm" variant="primary">Primary</UiButton>
              </UiControlSurface>
              <UiInput
                v-model="nestedText"
                :aria-label="localize(copy.nestedInput, props.locale)"
                data-nesting-level="inner-field"
              />
              <UiSurface
                surface="auto"
                glass-nesting="inherit"
                class="rounded-control p-2 text-caption text-secondary"
                data-nesting-level="inherit-surface"
              >
                {{ localize(copy.borrowed, props.locale) }}
              </UiSurface>
              <div
                :class="overlaySurface"
                class="rounded-control p-2 text-caption text-primary"
                data-nesting-level="floating-overlay"
              >
                {{ localize(copy.floatingOverlay, props.locale) }}
              </div>
            </UiCard>
          </UiCard>
        </div>
      </div>

      <div class="playground-foundation-nesting-grid" data-mixed-nesting-matrix>
        <div
          v-for="parent in orderedMaterials"
          :key="`parent-${parent}`"
          :data-neoverse-material="parent"
          class="playground-core-material grid gap-3 rounded-card p-3"
        >
          <UiCard class="grid gap-3" :data-nesting-parent="parent">
            <span class="text-caption font-label text-primary">Parent: {{ parent }}</span>
            <div
              v-for="child in orderedMaterials"
              :key="`${parent}-${child}`"
              :data-neoverse-material="child"
              :data-nesting-pair="`${parent}-${child}`"
            >
              <UiCard class="grid gap-2" :data-nesting-child="`${parent}-${child}`">
                <span class="text-caption text-primary">{{ parent }} → {{ child }}</span>
                <UiButton size="sm" variant="secondary" :data-nesting-button="`${parent}-${child}`">
                  {{ child }}
                </UiButton>
              </UiCard>
            </div>
          </UiCard>
        </div>
      </div>
    </section>

    <!-- 4. States, Selection & Scroll Clipping -->
    <section
      v-if="frameView || activeScene === 'states'"
      class="grid min-w-0 gap-3"
      data-foundation-scene="states"
    >
      <h4 class="text-subtitle font-heading text-primary">
        {{ localize(copy.statesTitle, props.locale) }}
      </h4>
      <div class="playground-foundation-grid">
        <div
          v-for="material in orderedMaterials"
          :key="`states-${material}`"
          :data-neoverse-material="material"
          :data-states-column="material"
          class="playground-core-material grid gap-3 rounded-card p-4"
        >
          <div class="flex flex-wrap gap-2">
            <UiButton size="sm" variant="primary" data-state-btn="primary">Primary</UiButton>
            <UiButton size="sm" variant="secondary" data-state-btn="secondary">Secondary</UiButton>
            <UiButton size="sm" variant="danger" data-state-btn="danger">Danger</UiButton>
            <UiButton size="sm" variant="success" data-state-btn="success">Success</UiButton>
            <UiButton size="sm" variant="warning" data-state-btn="warning">Warning</UiButton>
            <UiButton size="sm" variant="accent" data-state-btn="accent">Accent</UiButton>
            <UiButton size="sm" variant="ghost" data-state-btn="ghost">Ghost</UiButton>
            <UiButton size="sm" variant="secondary" disabled data-state-btn="disabled"
              >Disabled</UiButton
            >
          </div>
          <div class="flex flex-wrap items-center gap-4">
            <UiCheckbox v-model="checkState[material]" label="Checked" />
            <UiSwitch v-model="switchState[material]" label="Enabled" />
          </div>
          <UiSegmentedControl
            v-model="segmentValue[material]"
            :options="segOptions"
            :aria-label="`${material} segmented`"
            class="justify-self-start"
          />
          <UiTabs :options="segOptions" v-bind="{ ariaLabel: `${material} tabs` }" />
          <div
            v-rails:vertical
            class="playground-foundation-scroll-box grid gap-2"
            :data-scroll-stage="material"
          >
            <UiCard v-for="n in 6" :key="n" class="flex items-center justify-between gap-2">
              <span class="text-caption text-primary">{{ material }} item #{{ n }}</span>
              <UiButton size="sm" variant="secondary">Open</UiButton>
            </UiCard>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
