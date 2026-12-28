import { createAnchoredTooltip } from '@neoverse-ui/overlay-runtime';
import { shallowRef, useId, watch } from 'vue';

/** Bind one UiTooltipSurface to a trigger or a group of triggers */
export function useAnchoredTooltip() {
  const activeTrigger = shallowRef<HTMLElement | null>(null);
  const tooltip = createAnchoredTooltip(`${useId()}-tooltip`, (update) => {
    activeTrigger.value = update(activeTrigger.value);
  });
  watch(
    activeTrigger,
    (trigger, _, onCleanup) => {
      if (!trigger) return;
      const cleanup = tooltip.mount(trigger);
      if (cleanup) onCleanup(cleanup);
    },
    { flush: 'post' },
  );
  return {
    activeTrigger,
    dismiss: tooltip.dismiss,
    triggerProps: {
      onPointerenter: tooltip.show,
      onPointerleave: tooltip.leave,
      onPointercancel: tooltip.leave,
      onFocus: tooltip.show,
      onBlur: tooltip.blur,
    },
    tooltipProps: tooltip.tooltipProps,
  };
}
