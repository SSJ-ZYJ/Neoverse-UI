<script setup lang="ts">
import { getSurfaceClass, type SurfaceRole } from '@neoverse-ui/tokens';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useSlots } from 'vue';
import type { ControlSurfaceProps } from '../../types';

defineOptions({ inheritAttrs: false });

type ControlSurfaceCompositionProps = ControlSurfaceProps & {
  /** Material role of the enclosing adapter; standalone groups use the default. */
  surfaceRole?: SurfaceRole;
  /** Move the active item background with the shared indicator in Dock. */
  navigationSelection?: boolean;
};

const props = withDefaults(defineProps<ControlSurfaceCompositionProps>(), {
  as: 'div',
  surfaceRole: 'group',
  hoverMode: 'auto',
  edgeMode: 'auto',
  scale: 'md',
});

const attrs = useAttrs();
const slots = useSlots();
const primary = ref<HTMLElement>();
const indicator = ref<HTMLElement>();
const indicatorReady = ref(false);
let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;
let frame = 0;
let measurementFrame = 0;
// Committed geometry lives in left/top/width/height; the flight between
// selections is a compositor translate away from that base, so the indicator
// never runs per-frame layout inside a glass surface. The destination size is
// committed before the flight, keeping one bar of constant painted length.
type IndicatorRect = { left: number; top: number; width: number; height: number };
let indicatorBase: IndicatorRect | undefined;
let indicatorTarget: IndicatorRect | undefined;

// The indicator's committed geometry lives in the group's own layout pixels,
// but the measured marker rect includes every rendered scale above it: CSS
// `zoom` and any ancestor `scale` transform. A visually magnified preview keeps
// its layout at 100%, so both must be divided out or the indicator is offset and
// sized twice and leaves the clipping group.
function getCumulativeScale(element: HTMLElement): number {
  let scale = 1;
  let current: HTMLElement | null = element;
  while (current) {
    const style = getComputedStyle(current);
    const zoom = Number.parseFloat(style.zoom);
    if (Number.isFinite(zoom) && zoom > 0) scale *= zoom;
    const factor = Number.parseFloat((style.scale || '1').split(/\s+/)[0] ?? '1');
    if (Number.isFinite(factor) && factor > 0) scale *= factor;
    current = current.parentElement;
  }
  return scale;
}

function sameIndicatorRect(first: IndicatorRect, second: IndicatorRect): boolean {
  return (
    first.left === second.left &&
    first.top === second.top &&
    first.width === second.width &&
    first.height === second.height
  );
}

function writeIndicatorGeometry(element: HTMLElement, rect: IndicatorRect): void {
  element.style.left = `${rect.left}px`;
  element.style.top = `${rect.top}px`;
  element.style.width = `${rect.width}px`;
  element.style.height = `${rect.height}px`;
  element.style.transform = '';
  // Inherit ancestor visibility so a hidden host (e.g. an inert boot shell)
  // never leaks a floating indicator before the navigation surface appears.
  element.style.visibility = 'inherit';
}

// The commit must land while the transform transition is disabled; otherwise
// restoring the base geometry retargets the flight back toward the old item.
function commitIndicator(element: HTMLElement, rect: IndicatorRect): void {
  element.style.transition = 'none';
  writeIndicatorGeometry(element, rect);
  void element.offsetWidth;
  element.style.transition = '';
}

function indicatorTransitionDisabled(element: HTMLElement): boolean {
  return getComputedStyle(element)
    .transitionDuration.split(',')
    .every((value) => Number.parseFloat(value) === 0);
}

function measureIndicator() {
  if (!props.navigationIndicator || !primary.value) return;
  const element = indicator.value;
  const marker = primary.value.querySelector<HTMLElement>(
    '.ui-navigation-item--active .ui-navigation-item__indicator',
  );
  const item = marker?.closest('.ui-navigation-item');
  if (!marker || !item || !element) {
    indicatorBase = undefined;
    indicatorTarget = undefined;
    indicatorReady.value = false;
    if (element) {
      element.style.visibility = 'hidden';
      element.style.transform = '';
    }
    return;
  }
  const group = primary.value.getBoundingClientRect();
  const rect = marker.getBoundingClientRect();
  const zoom = getCumulativeScale(primary.value);
  if (props.navigationSelection) {
    const plate = item.getBoundingClientRect();
    element.style.setProperty(
      '--neoverse-selection-offset',
      `${(plate.left - rect.left) / zoom}px`,
    );
    element.style.setProperty(
      '--neoverse-selection-block-offset',
      `${(plate.top - rect.top) / zoom}px`,
    );
    element.style.setProperty('--neoverse-selection-width', `${plate.width / zoom}px`);
    element.style.setProperty('--neoverse-selection-height', `${plate.height / zoom}px`);
  }
  const target: IndicatorRect = {
    left: (rect.left - group.left + (props.navigationSelection ? rect.width / 2 : 0)) / zoom,
    top: (rect.top - group.top + (props.navigationSelection ? rect.height / 2 : 0)) / zoom,
    width: rect.width / zoom,
    height: rect.height / zoom,
  };
  const previous = indicatorTarget;
  indicatorTarget = target;
  const base = indicatorBase;
  if (!base) {
    writeIndicatorGeometry(element, target);
    indicatorBase = target;
    if (!indicatorReady.value) {
      void nextTick().then(() => {
        frame = requestAnimationFrame(() => {
          indicatorReady.value = true;
        });
      });
    }
    return;
  }
  if (previous && sameIndicatorRect(target, previous)) return;
  if (base.width === 0 || base.height === 0 || indicatorTransitionDisabled(element)) {
    commitIndicator(element, target);
    indicatorBase = target;
    return;
  }
  const translateX = target.left - base.left;
  const translateY = target.top - base.top;
  // Take the destination size before the flight, then move only the position.
  // Scaling between markers would stretch the same bar mid-flight and read as
  // a drag instead of one bar travelling along its path.
  if (target.width !== previous?.width || target.height !== previous?.height) {
    element.style.width = `${target.width}px`;
    element.style.height = `${target.height}px`;
  }
  if (translateX || translateY) {
    element.style.transform = `translate(${translateX}px, ${translateY}px)`;
  } else {
    element.style.transform = '';
    indicatorBase = target;
  }
}

function settleIndicator(event: Event) {
  const transition = event as TransitionEvent;
  if (transition.propertyName !== 'transform' || transition.target !== indicator.value) return;
  const element = indicator.value;
  const target = indicatorTarget;
  const base = indicatorBase;
  if (!element || !target || !base) return;
  if (sameIndicatorRect(target, base) && element.style.transform === '') return;
  commitIndicator(element, target);
  indicatorBase = target;
}

function scheduleIndicatorMeasurement() {
  cancelAnimationFrame(measurementFrame);
  measurementFrame = requestAnimationFrame(measureIndicator);
}

onMounted(() => {
  if (
    !props.navigationIndicator ||
    !primary.value ||
    typeof ResizeObserver === 'undefined' ||
    typeof MutationObserver === 'undefined'
  )
    return;
  resizeObserver = new ResizeObserver(measureIndicator);
  const observeItems = () => {
    resizeObserver?.disconnect();
    if (!primary.value) return;
    resizeObserver?.observe(primary.value);
    for (const item of primary.value.querySelectorAll('.ui-navigation-item')) {
      resizeObserver?.observe(item);
    }
  };
  observeItems();
  mutationObserver = new MutationObserver((records) => {
    if (
      records.every((record) =>
        (record.target as HTMLElement).classList?.contains('ui-control-surface__indicator'),
      )
    )
      return;
    observeItems();
    measureIndicator();
    scheduleIndicatorMeasurement();
  });
  mutationObserver.observe(primary.value, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'aria-current'],
  });
  measureIndicator();
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  mutationObserver?.disconnect();
  cancelAnimationFrame(frame);
  cancelAnimationFrame(measurementFrame);
});
const surface = computed(() => props.surface ?? 'auto');
const classes = computed(() => [
  'ui-control-surface',
  getSurfaceClass(surface.value, props.surfaceRole),
  `ui-control-surface--scale-${props.scale}`,
]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <component
    :is="props.as"
    v-bind="forwardedAttrs"
    data-neoverse-size-motion
    :class="[
      classes,
      { 'ui-control-surface--shared-indicator': props.navigationIndicator },
      attrs.class,
    ]"
    :style="attrs.style"
    :data-surface="surface"
    :data-neoverse-navigation-indicator-ready="
      props.navigationIndicator && indicatorReady ? 'true' : undefined
    "
    :data-neoverse-surface-hover="props.hoverMode === 'static' ? 'static' : undefined"
    :data-neoverse-glass-edge-pass="props.edgeMode === 'local' ? 'css' : undefined"
  >
    <div ref="primary" class="ui-control-surface__group ui-control-surface__group--primary">
      <slot />
      <span
        v-if="props.navigationIndicator"
        ref="indicator"
        class="ui-control-surface__indicator"
        :class="{ 'ui-control-surface__indicator--selection': props.navigationSelection }"
        style="visibility: hidden"
        :data-ready="indicatorReady"
        aria-hidden="true"
        @transitionend="settleIndicator"
      >
        <span v-if="props.navigationSelection" class="ui-navigation-selection ui-dock__selection" />
      </span>
    </div>
    <template v-if="slots.trailing">
      <span class="ui-control-surface__divider" aria-hidden="true" />
      <div class="ui-control-surface__group ui-control-surface__group--trailing">
        <slot name="trailing" />
      </div>
    </template>
  </component>
</template>
