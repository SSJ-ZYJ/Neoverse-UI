import { createAnchoredTooltip } from '@neoverse-ui/overlay-runtime';
import { useId, useLayoutEffect, useMemo, useState } from 'react';

/** Bind one UiTooltipSurface to a trigger or a group of triggers */
export function useAnchoredTooltip() {
  const id = useId();
  const [activeTrigger, setActiveTrigger] = useState<HTMLElement | null>(null);
  const tooltip = useMemo(() => createAnchoredTooltip(`${id}-tooltip`, setActiveTrigger), [id]);
  useLayoutEffect(() => {
    if (activeTrigger) return tooltip.mount(activeTrigger);
  }, [activeTrigger, tooltip]);
  return {
    activeTrigger,
    dismiss: tooltip.dismiss,
    triggerProps: {
      onPointerEnter: tooltip.show,
      onPointerLeave: tooltip.leave,
      onPointerCancel: tooltip.leave,
      onFocus: tooltip.show,
      onBlur: tooltip.blur,
    },
    tooltipProps: tooltip.tooltipProps,
  };
}
