import type { AppearanceTransitionKind } from './appearance-transition.js';

export const cutoutAttribute = 'data-neoverse-appearance-cutout';
export const mirrorAttribute = 'data-neoverse-appearance-mirror';
const cutoutMask = '--neoverse-appearance-cutout-mask';
const cutoutPosition = '--neoverse-appearance-cutout-position';
const cutoutSize = '--neoverse-appearance-cutout-size';
const mirrorCenter = '--neoverse-appearance-mirror-center';
const returnFill = '--neoverse-appearance-return-fill';
const returnInk = '--neoverse-appearance-return-ink';
const returnSelected = '--neoverse-appearance-return-selected';
const returnThumb = '--neoverse-appearance-return-thumb';
const inheritedSegmentedTokens = [
  '--neoverse-control-segmented-option-height-sm',
  '--neoverse-control-segmented-option-min-width',
  '--neoverse-control-segmented-option-padding-inline-sm',
  '--neoverse-control-segmented-option-font-size-sm',
] as const;

function parseCssZoom(raw: string | undefined): number {
  if (!raw) return 1;
  const trimmed = raw.trim();
  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  return trimmed.endsWith('%') ? parsed / 100 : parsed;
}

// Measure cumulative zoom, CSS `scale`, and 2D transform scale between the
// control and the mirror mount host so cloned layout boxes match the live pill.
function measureCumulativeScale(
  element: HTMLElement,
  view: Window,
  host: HTMLElement,
  root: HTMLElement,
): { x: number; y: number } {
  let x = 1;
  let y = 1;
  if (typeof view.getComputedStyle !== 'function') return { x, y };
  let current: HTMLElement | null = element;
  while (current && current !== host && current !== root) {
    const style = view.getComputedStyle(current);
    const zoom = parseCssZoom(style.zoom);
    x *= zoom;
    y *= zoom;
    const scaleParts = (style.scale || '').trim().split(/\s+/);
    const sx = Number.parseFloat(scaleParts[0] ?? '');
    if (Number.isFinite(sx) && sx > 0) {
      const sy = Number.parseFloat(scaleParts[1] ?? '');
      x *= sx;
      y *= Number.isFinite(sy) && sy > 0 ? sy : sx;
    }
    const transform = style.transform;
    const Matrix =
      (view as Window & typeof globalThis).DOMMatrixReadOnly ?? globalThis.DOMMatrixReadOnly;
    if (transform && transform !== 'none' && typeof Matrix === 'function') {
      try {
        const matrix = new Matrix(transform);
        const mx = Math.hypot(matrix.a, matrix.b);
        const my = Math.hypot(matrix.c, matrix.d);
        if (Number.isFinite(mx) && mx > 0) x *= mx;
        if (Number.isFinite(my) && my > 0) y *= my;
      } catch {
        // Ignore unparseable synthetic transform strings in unit test stubs.
      }
    }
    current = current.parentElement;
  }
  return { x, y };
}

interface OutgoingControlTheme {
  readonly backdropLayers: readonly string[];
  readonly controlBackgroundColor: string;
  readonly controlBackgroundImage: string;
  readonly controlBorderColor: string;
  readonly controlBorderWidth: string;
  readonly controlBorderStyle: string;
  readonly controlBoxShadow: string;
  readonly sliderBackgroundColor: string;
  readonly sliderBackgroundImage: string;
  readonly sliderBorderColor: string;
  readonly sliderBoxShadow: string;
  readonly checkedColor: string;
  readonly uncheckedColor: string;
}

export interface AppearanceCutout {
  sync(
    control: HTMLElement | undefined,
    selectedOrigin: Element | undefined,
    active: boolean,
    animation?: Animation,
    playing?: boolean,
  ): void;
  syncTime(time: number, playing: boolean): void;
  clear(): void;
}

function isOpaqueOrVisible(color: string): boolean {
  return (
    color !== '' &&
    color !== 'transparent' &&
    color !== 'rgba(0, 0, 0, 0)' &&
    !color.endsWith('/ 0)')
  );
}

function captureOutgoingTheme(
  document: Document,
  view: Window,
  control: HTMLElement,
): OutgoingControlTheme {
  const read = (element: Element | null) =>
    element && typeof view.getComputedStyle === 'function' ? view.getComputedStyle(element) : null;

  const backdropLayers: string[] = [];
  const bodyColor = read(document.body ?? document.documentElement)?.backgroundColor ?? '';
  if (isOpaqueOrVisible(bodyColor)) backdropLayers.push(bodyColor);

  const ancestors: string[] = [];
  let ancestor = control.parentElement;
  while (ancestor && ancestor !== document.body && ancestor !== document.documentElement) {
    const color = read(ancestor)?.backgroundColor ?? '';
    if (isOpaqueOrVisible(color)) ancestors.push(color);
    ancestor = ancestor.parentElement;
  }
  for (let index = ancestors.length - 1; index >= 0; index -= 1) {
    const layer = ancestors[index];
    if (layer) backdropLayers.push(layer);
  }

  const controlStyle = read(control);
  const sliderStyle = read(control.querySelector('.ui-segmented-control__slider'));
  const checkedStyle = read(control.querySelector('button[role="radio"][aria-checked="true"]'));
  const uncheckedStyle = read(control.querySelector('button[role="radio"][aria-checked="false"]'));

  return {
    backdropLayers,
    controlBackgroundColor: controlStyle?.backgroundColor ?? '',
    controlBackgroundImage: controlStyle?.backgroundImage ?? '',
    controlBorderColor: controlStyle?.borderTopColor ?? '',
    controlBorderWidth: controlStyle?.borderTopWidth ?? '',
    controlBorderStyle: controlStyle?.borderTopStyle ?? '',
    controlBoxShadow: controlStyle?.boxShadow ?? '',
    sliderBackgroundColor: sliderStyle?.backgroundColor ?? '',
    sliderBackgroundImage: sliderStyle?.backgroundImage ?? '',
    sliderBorderColor: sliderStyle?.borderTopColor ?? '',
    sliderBoxShadow: sliderStyle?.boxShadow ?? '',
    checkedColor: checkedStyle?.color ?? uncheckedStyle?.color ?? '',
    uncheckedColor: uncheckedStyle?.color ?? checkedStyle?.color ?? '',
  };
}

function stripInteractiveAttributes(root: Element): void {
  root.removeAttribute('id');
  for (const attr of Array.from(root.attributes)) {
    if (attr.name.startsWith('data-playground-')) root.removeAttribute(attr.name);
  }
  for (const descendant of root.querySelectorAll('*')) {
    descendant.removeAttribute('id');
    descendant.removeAttribute('tabindex');
    descendant.removeAttribute('disabled');
    for (const attr of Array.from(descendant.attributes)) {
      if (attr.name.startsWith('data-playground-')) descendant.removeAttribute(attr.name);
    }
  }
}

// Removing a named region from the capture still leaves an opaque background
// over its live controls. Subtract their viewport boxes from the snapshot instead.
function captureLocaleCutouts(document: Document, view: Window, root: HTMLElement) {
  const layers: string[] = [];
  const selector =
    "[data-neoverse-appearance-chrome], .ui-segmented-control[data-variant='language']";
  for (const control of document.querySelectorAll(selector)) {
    // The trailing track moves with the translated labels. A stationary hole
    // over just the track would leave a second copy of the Dock behind it.
    const element = control.closest('.ui-dock') ?? control;
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    if (!width || !height || right <= 0 || bottom <= 0) continue;
    if (left >= view.innerWidth || top >= view.innerHeight) continue;
    layers.push(
      `linear-gradient(black, black) ${left}px ${top}px / ${width}px ${height}px no-repeat`,
    );
  }
  if (layers.length) {
    root.style.setProperty(cutoutMask, layers.join(', '));
    root.setAttribute(cutoutAttribute, '');
  }
}

// Only the local well needs a backing color. Keep the moving thumb and all
// interactive buttons in the live tree rather than mirroring their positions.
function prepareReturnColors(control: HTMLElement, palette: OutgoingControlTheme): void {
  const layers: string[] = [];
  const add = (color: string, image?: string) => {
    if (isOpaqueOrVisible(color)) layers.unshift(`linear-gradient(${color}, ${color})`);
    if (image && image !== 'none') layers.unshift(image);
  };
  for (const color of palette.backdropLayers) add(color);
  add(palette.controlBackgroundColor, palette.controlBackgroundImage);
  control.style.setProperty(returnFill, layers.join(', '));
  control.style.setProperty(returnInk, palette.uncheckedColor);
  control.style.setProperty(returnSelected, palette.checkedColor);
  // The incoming Glass filter may darken even a light fill. Crossfade the
  // outgoing paint on the moving thumb rather than animating its filter.
  layers.length = 0;
  add(palette.sliderBackgroundColor, palette.sliderBackgroundImage);
  control.style.setProperty(returnThumb, layers.join(', '));
}

/** Open the snapshot over the real switch or a synchronized outgoing mirror. */
export function createAppearanceCutout(
  document: Document,
  view: Window,
  root: HTMLElement,
  kind: AppearanceTransitionKind,
  initialControl: HTMLElement | undefined,
  revealOrigin?: { readonly x: number; readonly y: number },
): AppearanceCutout {
  if (kind === 'locale') captureLocaleCutouts(document, view, root);
  const capturedTheme =
    initialControl && (kind === 'theme-reveal' || kind === 'theme-fade')
      ? captureOutgoingTheme(document, view, initialControl)
      : undefined;

  const live = initialControl?.hasAttribute('data-neoverse-appearance-chrome')
    ? initialControl
    : undefined;
  let mirror: HTMLElement | undefined;
  let mirrorAnimation: Animation | undefined;
  let pendingTime: number | undefined;

  const findMirrorAnimation = () => {
    if (!mirror || typeof mirror.getAnimations !== 'function') return undefined;
    const expected =
      kind === 'theme-reveal' ? 'nv-theme-reveal-mirror' : 'nv-appearance-fade-mirror';
    return mirror
      .getAnimations()
      .find((entry) => 'animationName' in entry && entry.animationName === expected);
  };

  const applyClock = (time: number, playing: boolean) => {
    pendingTime = time;
    mirrorAnimation ??= findMirrorAnimation();
    if (!mirrorAnimation) return;
    if (playing) {
      mirrorAnimation.currentTime = time;
      mirrorAnimation.play();
    } else {
      mirrorAnimation.pause();
      mirrorAnimation.currentTime = time;
    }
  };

  const removeMirror = () => {
    mirror?.remove();
    mirror = undefined;
    mirrorAnimation = undefined;
  };

  const clear = () => {
    removeMirror();
    if (live) {
      live.removeAttribute('data-neoverse-appearance-returning');
      live.style.removeProperty(returnFill);
      live.style.removeProperty(returnInk);
      live.style.removeProperty(returnSelected);
      live.style.removeProperty(returnThumb);
    }
    root.removeAttribute(cutoutAttribute);
    root.style.removeProperty(cutoutMask);
    root.style.removeProperty(cutoutPosition);
    root.style.removeProperty(cutoutSize);
  };

  const sync = (
    control: HTMLElement | undefined,
    selectedOrigin: Element | undefined,
    active: boolean,
    animation?: Animation,
    playing = false,
  ) => {
    if (!active || !control || (kind !== 'theme-reveal' && kind !== 'theme-fade')) {
      clear();
      return;
    }
    const box = control.getBoundingClientRect();
    if (!box.width || !box.height) {
      clear();
      return;
    }
    const host = document.body ?? root;
    const scale = measureCumulativeScale(control, view, host, root);
    const scaled = Math.abs(scale.x - 1) > 0.001 || Math.abs(scale.y - 1) > 0.001;
    const style =
      typeof view.getComputedStyle === 'function' ? view.getComputedStyle(control) : null;
    const parsedRadius = style ? Number.parseFloat(style.borderTopLeftRadius) : 0;
    const radius = Math.min(
      Number.isFinite(parsedRadius) ? parsedRadius * Math.min(scale.x, scale.y) : 0,
      box.width / 2,
      box.height / 2,
    );
    const width = Number(box.width.toFixed(2));
    const height = Number(box.height.toFixed(2));
    const corner = Number(radius.toFixed(2));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${corner}" ry="${corner}" fill="black"/></svg>`;
    root.style.setProperty(cutoutMask, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    root.style.setProperty(cutoutPosition, `${box.left}px ${box.top}px`);
    root.style.setProperty(cutoutSize, `${box.width}px ${box.height}px`);
    root.setAttribute(cutoutAttribute, '');

    if (!capturedTheme) return;
    if (live) {
      prepareReturnColors(live, capturedTheme);
      return;
    }

    const liveButtons = Array.from(
      control.querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
    );
    const selectedIndex = Math.max(
      0,
      liveButtons.findIndex(
        (button) =>
          button === selectedOrigin ||
          (selectedOrigin === undefined && button.getAttribute('aria-checked') === 'true'),
      ),
    );
    const selectedButton =
      liveButtons[selectedIndex] ??
      control.querySelector<HTMLButtonElement>('button[role="radio"][aria-checked="true"]');

    // Extend the mirror container 1px past the cutout mask so anti-aliased
    // curved cutout pixels composite over 100% opaque outgoing backdrop instead
    // of leaking the incoming theme underneath as a 1px dark/light seam.
    const bleed = 1;
    removeMirror();
    const container = document.createElement('div');
    container.setAttribute(mirrorAttribute, kind);
    container.setAttribute('aria-hidden', 'true');
    container.setAttribute('inert', '');
    container.style.position = 'fixed';
    container.style.left = `${box.left - bleed}px`;
    container.style.top = `${box.top - bleed}px`;
    container.style.width = `${box.width + bleed * 2}px`;
    container.style.height = `${box.height + bleed * 2}px`;
    container.style.padding = `${bleed}px`;
    container.style.boxSizing = 'border-box';
    container.style.borderRadius = `${corner + bleed}px`;
    container.style.overflow = 'hidden';
    container.style.pointerEvents = 'none';
    container.style.zIndex = '2147483647';
    if (kind === 'theme-reveal' && revealOrigin) {
      const radiusProperty = '--neoverse-appearance-reveal-radius';
      container.style.setProperty(radiusProperty, root.style.getPropertyValue(radiusProperty));
      container.style.setProperty(
        mirrorCenter,
        `${revealOrigin.x - (box.left - bleed)}px ${revealOrigin.y - (box.top - bleed)}px`,
      );
    }

    for (const color of capturedTheme.backdropLayers) {
      const layer = document.createElement('span');
      layer.style.position = 'absolute';
      layer.style.inset = '0';
      layer.style.backgroundColor = color;
      layer.style.pointerEvents = 'none';
      container.append(layer);
    }

    const cloned = control.cloneNode(true) as HTMLElement;
    stripInteractiveAttributes(cloned);
    cloned.style.position = 'relative';
    cloned.style.margin = '0';
    cloned.style.zoom = '1';
    cloned.style.scale = 'none';
    if (scaled) {
      cloned.style.width = `${box.width / scale.x}px`;
      cloned.style.height = `${box.height / scale.y}px`;
      cloned.style.transformOrigin = '0 0';
      cloned.style.transform = `scale(${scale.x}, ${scale.y})`;
    } else {
      cloned.style.width = '100%';
      cloned.style.height = '100%';
      cloned.style.transform = 'none';
    }
    cloned.style.boxSizing = 'border-box';
    cloned.style.transition = 'none';
    cloned.style.backdropFilter = 'none';
    cloned.style.setProperty('-webkit-backdrop-filter', 'none');
    if (typeof style?.getPropertyValue === 'function') {
      for (const token of inheritedSegmentedTokens) {
        const value = style.getPropertyValue(token).trim();
        if (value) cloned.style.setProperty(token, value);
      }
    }
    if (capturedTheme.controlBackgroundColor) {
      cloned.style.backgroundColor = capturedTheme.controlBackgroundColor;
    }
    if (capturedTheme.controlBackgroundImage) {
      cloned.style.backgroundImage = capturedTheme.controlBackgroundImage;
    }
    if (capturedTheme.controlBorderColor) {
      cloned.style.borderColor = capturedTheme.controlBorderColor;
    }
    if (capturedTheme.controlBorderWidth) {
      cloned.style.borderWidth = capturedTheme.controlBorderWidth;
    }
    if (capturedTheme.controlBorderStyle) {
      cloned.style.borderStyle = capturedTheme.controlBorderStyle;
    }
    if (capturedTheme.controlBoxShadow) {
      cloned.style.boxShadow = capturedTheme.controlBoxShadow;
    }

    const clonedButtons = Array.from(
      cloned.querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
    );
    clonedButtons.forEach((button, index) => {
      const isSelected = index === selectedIndex;
      button.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      button.classList.toggle('ui-segmented-control__option--active', isSelected);
      button.style.transition = 'none';
      button.style.backgroundColor = 'transparent';
      const ink = isSelected ? capturedTheme.checkedColor : capturedTheme.uncheckedColor;
      if (ink) button.style.color = ink;
    });

    const clonedSlider = cloned.querySelector<HTMLElement>('.ui-segmented-control__slider');
    if (clonedSlider) {
      clonedSlider.removeAttribute('data-pressed');
      clonedSlider.removeAttribute('data-dragging');
      clonedSlider.removeAttribute('data-ready');
      clonedSlider.setAttribute('data-instant', '');
      clonedSlider.style.transition = 'none';
      clonedSlider.style.scale = '1';
      clonedSlider.style.backdropFilter = 'none';
      clonedSlider.style.setProperty('-webkit-backdrop-filter', 'none');
      if (capturedTheme.sliderBackgroundColor) {
        clonedSlider.style.backgroundColor = capturedTheme.sliderBackgroundColor;
      }
      if (capturedTheme.sliderBackgroundImage) {
        clonedSlider.style.backgroundImage = capturedTheme.sliderBackgroundImage;
      }
      if (capturedTheme.sliderBorderColor) {
        clonedSlider.style.borderColor = capturedTheme.sliderBorderColor;
      }
      if (capturedTheme.sliderBoxShadow) {
        clonedSlider.style.boxShadow = capturedTheme.sliderBoxShadow;
      }
      if (selectedButton) {
        clonedSlider.style.setProperty('--segment-active-offset', `${selectedButton.offsetLeft}px`);
        clonedSlider.style.setProperty('--segment-active-width', `${selectedButton.offsetWidth}px`);
      }
    }

    container.append(cloned);
    host.append(container);
    // Resolve the mirror's CSS animation synchronously so its first painted frame
    // matches the active view transition instead of flashing at t = 0.
    void container.offsetWidth;
    mirror = container;

    const currentTime =
      animation?.currentTime !== undefined && animation.currentTime !== null
        ? Number(animation.currentTime)
        : pendingTime;
    if (currentTime !== undefined) {
      applyClock(currentTime, playing);
    }
  };

  return {
    sync,
    syncTime(time, playing) {
      applyClock(time, playing);
    },
    clear,
  };
}
