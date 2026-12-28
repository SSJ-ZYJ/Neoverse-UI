<script setup lang="ts">
import {
  animateMotionTrack,
  type MotionTrackAnimation,
  resolveMotionDistance,
  sampleCubicBezier,
} from '@neoverse-ui/motion';
import { UiBadge, UiButton, UiCard, UiSurface } from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import LabIcon from '../../features/workspace/LabIcon.vue';
import { motionBaseGroups } from '../foundations/lab-data';

type TokenKind = 'Durations' | 'Easings' | 'Distances';

const props = withDefaults(
  defineProps<
    LabModuleProps & {
      category?: 'all' | 'durations' | 'easings' | 'distances';
    }
  >(),
  {
    category: 'all',
  },
);

const copy = {
  replayAll: localized('Replay', '重播对比'),
  clickHint: localized(
    'Select a card to replay one token, or use Replay to compare the whole group.',
    '选择卡片可单独重播，点击「重播对比」可同时播放整组动效。',
  ),
  groupHints: {
    Durations: localized(
      'Same track span, different duration tokens.',
      '相同轨道行程，对比真实时长。',
    ),
    Easings: localized(
      'Same 560ms run, comparing acceleration curves and spring overshoot.',
      '统一 560ms，对比加速度曲线与弹簧回弹。',
    ),
    Distances: localized(
      'Real pixel displacement resolved directly from each travel token.',
      '直接解析每个行程令牌的真实像素位移。',
    ),
  },
} as const;

const categoryMap: Record<'durations' | 'easings' | 'distances', TokenKind> = {
  durations: 'Durations',
  easings: 'Easings',
  distances: 'Distances',
};

const motionBaseEntries = computed(() =>
  motionBaseGroups
    .filter((group) => props.category === 'all' || group.label.en === categoryMap[props.category])
    .map((group) => ({
      ...group,
      kind: group.label.en as TokenKind,
      entries: Object.entries(group.values),
    })),
);

const rootEl = ref<HTMLElement | null>(null);
const trackRefs = new Map<string, HTMLElement>();
const puckRefs = new Map<string, HTMLElement>();
const activeRuns = new Map<string, MotionTrackAnimation>();
const cursorEls = new Map<string, SVGCircleElement>();
const cursorRuns = new Map<string, Animation>();
const resolvedDistances = reactive<Record<string, string>>({});

function setTrackRef(id: string, element: unknown): void {
  if (element instanceof HTMLElement) {
    trackRefs.set(id, element);
  } else {
    trackRefs.delete(id);
  }
}

function setPuckRef(id: string, element: unknown): void {
  if (element instanceof HTMLElement) {
    puckRefs.set(id, element);
  } else {
    puckRefs.delete(id);
  }
}

function setCursorRef(id: string, element: unknown): void {
  if (element instanceof SVGCircleElement) {
    cursorEls.set(id, element);
  } else {
    cursorEls.delete(id);
  }
}

// Drive the curve cursor with a single compositor-friendly transform animation
// instead of per-frame cx/cy DOM writes, which partially repaint backdrop-filter
// glass cards on every animation frame.
function animateCursor(id: string, value: string): void {
  const cursor = cursorEls.get(id);
  if (!cursor) return;
  cursorRuns.get(id)?.cancel();
  cursorRuns.delete(id);

  const dxMax = 64;
  const dyScale = -48;
  cursor.style.visibility = 'visible';
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    typeof cursor.animate !== 'function'
  ) {
    const eased = sampleCubicBezier(value, 1);
    cursor.style.transform = `translate(${dxMax}px, ${(eased * dyScale).toFixed(2)}px)`;
    return;
  }

  const steps = 32;
  const frames: Keyframe[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const eased = sampleCubicBezier(value, t);
    frames.push({
      transform: `translate(${(t * dxMax).toFixed(2)}px, ${(eased * dyScale).toFixed(2)}px)`,
      offset: t,
      easing: 'linear',
    });
  }
  const run = cursor.animate(frames, { duration: 560, easing: 'linear', fill: 'forwards' });
  cursorRuns.set(id, run);
  void run.finished
    .catch(() => undefined)
    .then(() => {
      if (cursorRuns.get(id) === run) cursorRuns.delete(id);
    });
}

function measureDistanceReadouts(): void {
  const host = rootEl.value ?? document.documentElement;
  for (const group of motionBaseGroups) {
    if (group.label.en !== 'Distances') continue;
    for (const [key, value] of Object.entries(group.values)) {
      const px = resolveMotionDistance(value, host);
      resolvedDistances[key] = `${Math.round(px)}px`;
    }
  }
}

function bezierPath(easing: string): string {
  const match =
    /cubic-bezier\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)/.exec(easing);
  if (match === null) return 'M 8 56 L 72 8';
  const x1 = 8 + Number(match[1]) * 64;
  const y1 = 56 - Number(match[2]) * 48;
  const x2 = 8 + Number(match[3]) * 64;
  const y2 = 56 - Number(match[4]) * 48;
  return `M 8 56 C ${x1.toFixed(1)} ${y1.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}, 72 8`;
}

function triggerItem(kind: TokenKind, key: string, value: string): void {
  const id = `${kind}:${key}`;
  const puck = puckRefs.get(id);
  const track = trackRefs.get(id) ?? puck?.parentElement ?? null;
  if (!puck || !track) return;

  activeRuns.get(id)?.cancel();

  if (kind === 'Durations') {
    activeRuns.set(
      id,
      animateMotionTrack(puck, {
        track,
        distance: 'full',
        duration: value,
        easing: '--neoverse-motion-easing-standard',
      }),
    );
    return;
  }

  if (kind === 'Easings') {
    const isSpring = key === 'spring';
    animateCursor(id, value);
    const handle = animateMotionTrack(puck, {
      track,
      distance: 'full',
      travelRatio: isSpring ? 0.84 : 1,
      duration: 560,
      easing: value,
    });
    activeRuns.set(id, handle);
    return;
  }

  activeRuns.set(
    id,
    animateMotionTrack(puck, {
      track,
      distance: value,
      duration: '--neoverse-motion-duration-standard',
      easing: '--neoverse-motion-easing-emphasized',
    }),
  );
}

function replayGroup(kind: TokenKind, entries: readonly [string, string][]): void {
  for (const [key, value] of entries) {
    triggerItem(kind, key, value);
  }
}

let mountFrame = 0;

onMounted(() => {
  measureDistanceReadouts();
  mountFrame = requestAnimationFrame(() => {
    for (const group of motionBaseEntries.value) {
      replayGroup(group.kind, group.entries);
    }
  });
});

onBeforeUnmount(() => {
  cancelAnimationFrame(mountFrame);
  for (const run of activeRuns.values()) {
    run.cancel();
  }
  activeRuns.clear();
  for (const run of cursorRuns.values()) run.cancel();
  cursorRuns.clear();
});
</script>

<template>
  <div
    ref="rootEl"
    class="motion-tokens grid w-full min-w-0 max-w-reading-wide grid-cols-1 gap-5"
    data-motion-tokens
  >
    <p class="px-4 text-caption text-secondary">{{ localize(copy.clickHint, props.locale) }}</p>

    <UiSurface
      v-for="group in motionBaseEntries"
      :key="group.label.en"
      surface="none"
      class="playground-specimen-panel grid min-w-0 gap-3"
      :data-motion-token-group="group.kind.toLowerCase()"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <LabSpecimenHeader
          class="flex-[1_1_16rem]"
          :title="localize(group.label, props.locale)"
          :description="localize(copy.groupHints[group.kind], props.locale)"
        />
        <UiButton
          size="sm"
          variant="secondary"
          :data-motion-token-replay="group.kind.toLowerCase()"
          @click="replayGroup(group.kind, group.entries)"
        >
          <LabIcon name="replay" />
          <span>{{ localize(copy.replayAll, props.locale) }}</span>
        </UiButton>
      </div>

      <div
        class="motion-tokens__list"
        :class="group.kind === 'Easings' && 'motion-tokens__list--curves'"
      >
        <UiCard
          v-for="[ key, value ] in group.entries"
          :key="key"
          as="button"
          type="button"
          class="motion-token-card ui-surface-interactive"
          :data-motion-token="`${group.kind.toLowerCase()}-${key}`"
          @click="triggerItem(group.kind, key, value)"
        >
          <div class="motion-token-card__header">
            <strong class="text-label-sm font-label text-primary">{{ key }}</strong>
            <div class="motion-token-card__meta">
              <UiBadge
                v-if="group.kind === 'Distances' && resolvedDistances[key]"
                size="sm"
                variant="info"
              >
                {{ resolvedDistances[key] }}
              </UiBadge>
              <code class="text-code text-secondary">{{ value }}</code>
            </div>
          </div>

          <div
            v-if="group.kind === 'Easings'"
            class="motion-token-card__curve ui-surface-well"
            aria-hidden="true"
          >
            <svg viewBox="0 0 80 64" class="motion-token-card__svg" aria-hidden="true">
              <line x1="8" y1="56" x2="72" y2="56" class="motion-token-card__axis" />
              <line x1="8" y1="8" x2="8" y2="56" class="motion-token-card__axis" />
              <line x1="8" y1="56" x2="72" y2="8" class="motion-token-card__guide" />
              <path :d="bezierPath(value)" class="motion-token-card__path" />
              <circle cx="8" cy="56" r="2.5" class="motion-token-card__dot" />
              <circle cx="72" cy="8" r="2.5" class="motion-token-card__dot" />
              <circle
                :ref="(el) => setCursorRef(`${group.kind}:${key}`, el)"
                cx="8"
                cy="56"
                r="3.75"
                class="motion-token-card__cursor"
                style="visibility: hidden;"
              />
            </svg>
          </div>

          <div
            class="motion-token-card__track ui-surface-well"
            :data-kind="group.kind.toLowerCase()"
            aria-hidden="true"
          >
            <span
              :ref="(el) => setTrackRef(`${group.kind}:${key}`, el)"
              class="motion-token-card__lane"
            >
              <span v-if="group.kind === 'Distances'" class="motion-token-card__origin" />
              <span
                v-if="group.kind === 'Distances'"
                class="motion-token-card__distance-span"
                :style="{ inlineSize: `var(${value})` }"
              />
              <span
                v-if="group.kind === 'Easings' && key === 'spring'"
                class="motion-token-card__spring-target"
              />
              <span
                :ref="(el) => setPuckRef(`${group.kind}:${key}`, el)"
                class="motion-token-card__puck"
                :data-motion-puck="`${group.kind.toLowerCase()}-${key}`"
              />
            </span>
          </div>
        </UiCard>
      </div>
    </UiSurface>
  </div>
</template>

<style scoped>
.motion-tokens__list {
  display: grid;
  gap: var(--neoverse-space-3);
}

.motion-tokens__list--curves {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
}

.motion-token-card {
  display: grid;
  inline-size: 100%;
  min-inline-size: 0;
  gap: var(--neoverse-space-3);
  text-align: start;
  cursor: pointer;
}

.motion-token-card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
}

.motion-tokens__list--curves .motion-token-card {
  grid-row: span 3;
  grid-template-rows: subgrid;
}

.motion-tokens__list--curves .motion-token-card__header {
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
}

.motion-token-card__meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--neoverse-space-2);
}

.motion-token-card__header code {
  overflow-wrap: anywhere;
}

.motion-token-card__curve {
  display: grid;
  place-items: center;
  padding: var(--neoverse-space-3) var(--neoverse-space-2);
  border-radius: var(--neoverse-radius-control);
}

.motion-token-card__svg {
  inline-size: 5rem;
  block-size: 4rem;
  overflow: visible;
}

.motion-token-card__axis {
  stroke: var(--neoverse-color-border-subtle);
  stroke-width: 1;
}

.motion-token-card__guide {
  stroke: var(--neoverse-color-border-default);
  stroke-dasharray: 2 3;
  stroke-width: 1;
}

.motion-token-card__path {
  fill: none;
  stroke: var(--neoverse-color-accent-primary);
  stroke-linecap: round;
  stroke-width: 2.25;
}

.motion-token-card__dot {
  fill: var(--neoverse-color-accent-primary);
}

.motion-token-card__cursor {
  fill: var(--neoverse-color-accent-secondary);
  stroke: var(--neoverse-color-surface-canvas);
  stroke-width: 1.5;
}

.motion-token-card__track {
  position: relative;
  display: flex;
  align-items: center;
  block-size: 2.25rem;
  padding-inline: var(--neoverse-space-2);
  border-radius: var(--neoverse-radius-pill);
}

.motion-token-card__lane {
  position: relative;
  display: block;
  inline-size: 100%;
  block-size: 1.5rem;
}

.motion-token-card__origin {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border-radius: var(--neoverse-radius-pill);
  border: var(--neoverse-border-width-thin) dashed var(--neoverse-color-border-strong);
}

.motion-token-card__distance-span {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 0.75rem;
  block-size: var(--neoverse-border-width-strong);
  transform: translateY(-50%);
  border-radius: var(--neoverse-radius-pill);
  background: var(--neoverse-color-accent-primary);
  opacity: 0.45;
}

.motion-token-card__spring-target {
  position: absolute;
  inset-block: 0.125rem;
  inset-inline-start: calc((100% - 1.5rem) * 0.84 + 0.75rem);
  inline-size: var(--neoverse-border-width-strong);
  border-radius: var(--neoverse-radius-pill);
  background: var(--neoverse-color-border-strong);
}

.motion-token-card__puck {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border-radius: var(--neoverse-radius-pill);
  background: var(--neoverse-color-accent-primary);
  box-shadow: var(--neoverse-shadow-control);
  will-change: transform;
}
</style>
