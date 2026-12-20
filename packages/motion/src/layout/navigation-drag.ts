import { activateDragTarget, attachPointerDrag, type DragFocusOptions } from './selection-drag.js';

export interface NavigationDragOptions extends DragFocusOptions {
  readonly axis: 'x' | 'y';
  readonly groupSelector?: string;
  readonly onPreview: (offset: number) => void;
  readonly onEnd: () => void;
}

/** Preview a drag from the active navigation item and activate a native destination on release. */
export function attachNavigationDrag(
  track: HTMLElement,
  indicator: HTMLElement,
  options: NavigationDragOptions,
): () => void {
  const pressSelector = '.ui-navigation-item--active';
  const forcedColors = track.ownerDocument.defaultView?.matchMedia('(forced-colors: active)');
  let dragging = false;
  const end = () => {
    if (!dragging) return;
    dragging = false;
    options.onEnd();
  };
  return attachPointerDrag<HTMLElement>(track, {
    axis: options.axis,
    optionSelector: '.ui-navigation-item:is(a[href], button)',
    pressSelector,
    ...(options.groupSelector ? { groupSelector: options.groupSelector } : {}),
    canStart: () => indicator.dataset.ready === 'true' && !forcedColors?.matches,
    onMove: (drag) => {
      dragging = true;
      options.onPreview(drag.center - drag.startCenter);
    },
    onRelease: (nearest, button) => {
      end();
      if (nearest && nearest !== button && button.matches(pressSelector)) {
        activateDragTarget(nearest, options);
      }
    },
    onEnd: end,
  });
}
