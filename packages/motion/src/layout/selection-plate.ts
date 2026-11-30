export interface SelectionPlateOptions {
  /**
   * Elements that form independent selection groups. Moving between groups
   * resets the plate at the destination instead of travelling across the
   * group boundary.
   */
  groupSelector?: string;
}

/**
 * Move a full selection plate between items that may sit inside different
 * layout wrappers. The plate keeps its component-owned paint; this runtime
 * only publishes geometry through the shared selection properties.
 */
export function attachSelectionPlate(
  track: HTMLElement,
  indicator: HTMLElement,
  selectedSelector: string,
  options: SelectionPlateOptions = {},
): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;
  const ownerView = view as Window & typeof globalThis;

  let measureFrame = 0;
  let readyFrame = 0;
  let ready = false;
  let previousSelected: HTMLElement | undefined;

  // The measured rect includes every rendered scale above the track. CSS zoom
  // and ancestor scale transforms multiply, so both are divided out before the
  // geometry is written back as layout pixels.
  function cumulativeScale(element: HTMLElement): number {
    let scale = 1;
    let current: HTMLElement | null = element;
    while (current) {
      const style = ownerView.getComputedStyle(current);
      const zoom = Number.parseFloat(style.zoom);
      if (Number.isFinite(zoom) && zoom > 0) scale *= zoom;
      const factor = Number.parseFloat((style.scale || '1').split(/\s+/)[0] ?? '1');
      if (Number.isFinite(factor) && factor > 0) scale *= factor;
      current = current.parentElement;
    }
    return scale;
  }

  function write(name: string, value: string): void {
    if (indicator.style.getPropertyValue(name) !== value) {
      indicator.style.setProperty(name, value);
    }
  }

  const measure = () => {
    measureFrame = 0;
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    if (!selected) {
      previousSelected = undefined;
      ownerView.cancelAnimationFrame(readyFrame);
      ready = false;
      indicator.dataset.ready = 'false';
      return;
    }
    const trackRect = track.getBoundingClientRect();
    const selectedRect = selected.getBoundingClientRect();
    if (selectedRect.width === 0 || selectedRect.height === 0) {
      previousSelected = undefined;
      ownerView.cancelAnimationFrame(readyFrame);
      ready = false;
      indicator.dataset.ready = 'false';
      return;
    }
    const groupSelector = options.groupSelector;
    const crossesGroup =
      groupSelector !== undefined &&
      previousSelected !== undefined &&
      previousSelected.closest(groupSelector) !== selected.closest(groupSelector);
    const scale = cumulativeScale(track);
    const offset =
      (selectedRect.left - trackRect.left) / scale - track.clientLeft + track.scrollLeft;
    const blockOffset =
      (selectedRect.top - trackRect.top) / scale - track.clientTop + track.scrollTop;
    if (crossesGroup) indicator.dataset.instant = '';
    write('--neoverse-selection-offset', `${offset}px`);
    write('--neoverse-selection-block-offset', `${blockOffset}px`);
    write('--neoverse-selection-width', `${selectedRect.width / scale}px`);
    write('--neoverse-selection-height', `${selectedRect.height / scale}px`);
    if (crossesGroup) {
      // Commit the destination geometry before restoring transitions so the
      // plate never flies across a group boundary.
      void indicator.offsetWidth;
      delete indicator.dataset.instant;
    }
    previousSelected = selected;
    if (!ready) {
      readyFrame = ownerView.requestAnimationFrame(() => {
        ready = true;
        indicator.dataset.ready = 'true';
      });
    }
  };

  const schedule = () => {
    if (measureFrame) return;
    measureFrame = ownerView.requestAnimationFrame(measure);
  };

  const ResizeConstructor = ownerView.ResizeObserver ?? globalThis.ResizeObserver;
  const resize =
    ResizeConstructor === undefined ? undefined : new ResizeConstructor(() => schedule());
  const observeSizes = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(track);
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    if (selected) resize.observe(selected);
  };

  const changes = new ownerView.MutationObserver(() => {
    observeSizes();
    schedule();
  });
  changes.observe(track, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'aria-current', 'aria-selected', 'hidden'],
  });
  observeSizes();
  measure();

  return () => {
    changes.disconnect();
    resize?.disconnect();
    ownerView.cancelAnimationFrame(measureFrame);
    ownerView.cancelAnimationFrame(readyFrame);
  };
}
