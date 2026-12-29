<script setup lang="ts">
import type { PresenceVariant } from '@neoverse-ui/motion';
import {
  sharedElementAttrs,
  UiBadge,
  UiButton,
  UiCard,
  UiCollapse,
  UiGrid,
  UiReveal,
  UiSegmentedControl,
  UiStack,
  UiStagger,
  UiSurface,
  useScopedLayoutReflow,
  useSharedElementTransition,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { type Locale, localize, localized } from '../../content/locale';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import { vRails } from '../../runtime/scrollbars';

const props = defineProps<{ locale: Locale }>();

const variant = ref<PresenceVariant>('rise');
const repeatReveal = ref(true);
const detailsOpen = ref(false);
const reversed = ref(false);
const activeWorkId = ref<string | null>(null);
const staggerRef = ref<{ replay(): void } | null>(null);
const reflowStage = ref<HTMLElement | null>(null);
const morphStage = ref<HTMLElement | null>(null);

// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const reflow = useScopedLayoutReflow(reflowStage);
// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const sharedTransition = useSharedElementTransition(morphStage);

const copy = {
  scrollTitle: localized('Scroll reveal and stagger', '滚动入场与交错播放'),
  scrollHint: localized(
    'Scroll the preview to reveal sections and cards in sequence. The last card moves without fading.',
    '滚动预览区，观察区块与卡片依次入场。最后一张卡片只移动，不淡入。',
  ),
  variantLabel: localized('Reveal preset', '揭示预设'),
  modeLabel: localized('Playback', '播放模式'),
  repeat: localized('Repeat', '重复播放'),
  once: localized('Once', '仅播放一次'),
  replay: localized('Replay stagger', '重播队列'),
  collapseTitle: localized('Collapse', '展开与收起'),
  collapseShow: localized('Show technical notes', '展开技术说明'),
  collapseHide: localized('Hide technical notes', '收起技术说明'),
  collapseBody: localized(
    'UiCollapse wraps animateDisclosure with SSR hidden/inert guards, natural height measurement, and mid-flight reversal.',
    'UiCollapse 封装了 animateDisclosure，提供 SSR hidden/inert 保护、真实高度测量与快速反向接续。',
  ),
  reflowTitle: localized('Layout reflow', '布局重排'),
  reflowSwap: localized('Reverse cards', '反转卡片顺序'),
  morphTitle: localized('Shared-element handoff', '共享元素过渡'),
  morphBack: localized('Back to grid', '返回列表'),
} as const;

const t = (key: keyof typeof copy) => localize(copy[key], props.locale);

const cards = [
  {
    id: 'orbit',
    title: localized('Orbit grid', '轨道网格'),
    summary: localized('Container-aware card cadence.', '跟随容器断点的卡片节律。'),
    cover: 'radial-gradient(circle at 64% 40%, #ffd58e 0 16%, #546ee8 17% 36%, #20264c 37%)',
  },
  {
    id: 'canopy',
    title: localized('Canopy prose', '林冠阅读'),
    summary: localized('SSR-safe progressive reveal.', 'SSR 可访问的渐进式揭示。'),
    cover: 'linear-gradient(145deg, #d2ec9b 0 18%, #439d76 19% 54%, #1c554a 55%)',
  },
  {
    id: 'dunes',
    title: localized('Dunes shell', '沙丘外壳'),
    summary: localized('Reduced-motion ready transitions.', '自动遵循减少动效偏好。'),
    cover: 'linear-gradient(154deg, #652d5c 0 28%, #ce6b70 29% 56%, #ffbe84 57%)',
  },
] as const;

const orderedCards = computed(() => (reversed.value ? [...cards].reverse() : [...cards]));
const activeWork = computed(() => cards.find((item) => item.id === activeWorkId.value) ?? null);

const variantOptions = [
  { value: 'rise', label: 'rise' },
  { value: 'slide-start', label: 'slide-start' },
  { value: 'pop', label: 'pop' },
  { value: 'fade', label: 'fade' },
];

const modeOptions = computed(() => [
  { value: 'repeat', label: t('repeat') },
  { value: 'once', label: t('once') },
]);

const modeValue = computed({
  get: () => (repeatReveal.value ? 'repeat' : 'once'),
  set: (next: string) => {
    repeatReveal.value = next === 'repeat';
  },
});

async function flipCards(): Promise<void> {
  await reflow.run(() => {
    reversed.value = !reversed.value;
  });
}

async function openWork(id: string): Promise<void> {
  await sharedTransition.transition(
    id,
    () => {
      activeWorkId.value = id;
    },
    { direction: 'forward', focusSelector: '[data-declarative-morph-back]' },
  );
}

async function closeWork(): Promise<void> {
  const id = activeWorkId.value;
  if (!id) return;
  await sharedTransition.transition(
    id,
    () => {
      activeWorkId.value = null;
    },
    { direction: 'backward', focusSelector: `[data-declarative-morph-card="${id}"]` },
  );
}
</script>

<template>
  <UiStack :gap="5" class="w-full min-w-0" data-contract-declarative-motion>
    <UiCard class="grid min-w-0 grid-cols-1 gap-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <LabSpecimenHeader
          class="flex-[1_1_18rem]"
          :title="t('scrollTitle')"
          :description="t('scrollHint')"
        />
        <UiButton
          size="sm"
          variant="secondary"
          data-declarative-stagger-replay
          @click="staggerRef?.replay()"
        >
          {{ t('replay') }}
        </UiButton>
      </div>

      <UiStack direction="row" :gap="3" wrap="wrap" align="center">
        <div v-rails:horizontal class="playground-scroll-strip min-w-0">
          <UiSegmentedControl
            v-model="variant"
            size="sm"
            :options="variantOptions"
            :aria-label="t('variantLabel')"
          />
        </div>
        <div v-rails:horizontal class="playground-scroll-strip min-w-0">
          <UiSegmentedControl
            v-model="modeValue"
            size="sm"
            :options="modeOptions"
            :aria-label="t('modeLabel')"
          />
        </div>
      </UiStack>

      <UiSurface
        as="section"
        surface="none"
        data-neoverse-scroll-root
        data-declarative-scroll-root
        tabindex="0"
        :aria-label="t('scrollTitle')"
        v-rails:vertical
        class="grid max-h-72 min-w-0 grid-cols-1 gap-4 overflow-y-auto rounded-card border border-subtle p-4"
      >
        <UiReveal :variant="variant" :once="!repeatReveal" data-declarative-reveal-first>
          <UiSurface surface="auto" class="grid gap-1 rounded-card p-4">
            <UiBadge size="sm" variant="info">UiReveal · {{ variant }}</UiBadge>
            <p class="text-body-sm text-secondary">
              {{ localize(cards[0].summary, props.locale) }}
            </p>
          </UiSurface>
        </UiReveal>

        <UiStagger
          ref="staggerRef"
          :variant="variant"
          :step="45"
          trigger="visible"
          :once="!repeatReveal"
          class="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3"
          data-declarative-stagger-grid
        >
          <UiCard v-for="card in cards" :key="card.id" class="grid gap-1">
            <strong class="text-label-sm font-label text-primary">
              {{ localize(card.title, props.locale) }}
            </strong>
            <p class="text-caption text-secondary">{{ localize(card.summary, props.locale) }}</p>
          </UiCard>
        </UiStagger>

        <UiReveal
          :variant="variant"
          :fade="false"
          distance="near"
          :once="!repeatReveal"
          data-declarative-reveal-glass
        >
          <UiCard class="grid gap-1">
            <UiBadge size="sm" variant="neutral">fade=false</UiBadge>
            <p class="text-body-sm text-secondary">
              {{ localize(cards[2].summary, props.locale) }}
            </p>
          </UiCard>
        </UiReveal>
      </UiSurface>
    </UiCard>

    <UiGrid :columns="{ base: 1, lg: 2 }" :gap="4">
      <UiCard class="grid content-start gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <LabSpecimenHeader :title="t('collapseTitle')" />
          <UiButton
            size="sm"
            variant="secondary"
            :aria-expanded="detailsOpen"
            data-declarative-collapse-toggle
            @click="detailsOpen = !detailsOpen"
          >
            {{ detailsOpen ? t('collapseHide') : t('collapseShow') }}
          </UiButton>
        </div>
        <UiCollapse :open="detailsOpen" data-declarative-collapse-panel>
          <p class="border-t border-subtle pt-3 text-body-sm text-secondary">
            {{ t('collapseBody') }}
          </p>
        </UiCollapse>
      </UiCard>

      <UiCard class="grid content-start gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <LabSpecimenHeader :title="t('reflowTitle')" />
          <UiButton size="sm" variant="secondary" data-declarative-reflow-toggle @click="flipCards">
            {{ t('reflowSwap') }}
          </UiButton>
        </div>
        <div ref="reflowStage" class="grid grid-cols-3 gap-2">
          <div
            v-for="card in orderedCards"
            :key="card.id"
            data-neoverse-layout-item
            class="grid min-w-0 place-items-center rounded-control border border-subtle bg-surface-subtle p-2 text-center text-label-sm font-label wrap-anywhere text-primary"
          >
            {{ localize(card.title, props.locale) }}
          </div>
        </div>
      </UiCard>
    </UiGrid>

    <UiCard class="grid min-w-0 grid-cols-1 gap-3">
      <LabSpecimenHeader :title="t('morphTitle')" />
      <div ref="morphStage" class="min-w-0">
        <article v-if="activeWork" class="grid max-w-reading gap-3">
          <UiButton
            size="sm"
            variant="secondary"
            class="justify-self-start"
            data-declarative-morph-back
            @click="closeWork"
          >
            {{ t('morphBack') }}
          </UiButton>
          <div
            v-bind="sharedElementAttrs(activeWork.id)"
            class="ui-aspect-ratio rounded-card"
            data-nv-aspect="16/9"
            :style="{ backgroundImage: activeWork.cover }"
          />
          <strong class="text-title-sm font-title text-primary">
            {{ localize(activeWork.title, props.locale) }}
          </strong>
        </article>
        <UiGrid v-else :columns="{ base: 1, sm: 3 }" :gap="3">
          <button
            v-for="card in cards"
            :key="card.id"
            type="button"
            :data-declarative-morph-card="card.id"
            class="grid cursor-pointer gap-2 rounded-card text-start"
            @click="openWork(card.id)"
          >
            <span
              v-bind="sharedElementAttrs(card.id)"
              class="ui-aspect-ratio rounded-card"
              data-nv-aspect="16/9"
              :style="{ backgroundImage: card.cover }"
            />
            <span class="text-label-sm font-label text-primary">
              {{ localize(card.title, props.locale) }}
            </span>
          </button>
        </UiGrid>
      </div>
    </UiCard>
  </UiStack>
</template>
