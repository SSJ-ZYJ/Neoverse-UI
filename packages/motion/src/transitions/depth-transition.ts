import { motionRoles } from '../foundation/motion-tokens.js';
import { resolveMotionDuration, resolveMotionEasing } from '../layout/motion-track.js';

export interface DepthTransitionOptions {
  readonly direction?: 'forward' | 'backward';
  /** The element the viewer moves toward. The viewport center is the fallback. */
  readonly origin?: HTMLElement | null;
}

const running = new WeakMap<HTMLElement, () => void>();

/** Cancels a local transition and removes the noninteractive outgoing view. */
export function stopDepthTransition(layer: HTMLElement | null): void {
  if (layer) running.get(layer)?.();
}

/**
 * Capture a local view before a synchronous DOM update. Play the returned
 * callback after rendering. The caller supplies an empty, positioned overlay
 * layer alongside the live view inside a clipped viewport.
 */
export function captureDepthTransition(
  current: HTMLElement | null,
  layer: HTMLElement | null,
  { direction = 'forward', origin }: DepthTransitionOptions = {},
): (() => void) | undefined {
  if (!current || !layer) return;
  stopDepthTransition(layer);
  const owner = current.ownerDocument.defaultView;
  const preference = owner?.matchMedia('(prefers-reduced-motion: reduce)');
  if (!preference || preference.matches || typeof current.animate !== 'function') return;
  const duration = resolveMotionDuration(motionRoles.spatial.duration, current) * 0.8;
  if (duration <= 1 || !current.offsetHeight || !current.offsetWidth) return;

  const rect = current.getBoundingClientRect();
  const tile = origin?.getBoundingClientRect();
  const position = (offset: number, size: number) =>
    `${size > 0 ? Math.min(100, Math.max(0, (offset / size) * 100)) : 50}%`;
  const pivot = tile
    ? `${position(tile.left + tile.width / 2 - rect.left, rect.width)} ${position(tile.top + tile.height / 2 - rect.top, rect.height)}`
    : '50% 50%';

  const copy = current.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.removeAttribute('id');
  for (const node of copy.querySelectorAll('[id], [name], [form]')) {
    node.removeAttribute('id');
    node.removeAttribute('name');
    node.removeAttribute('form');
  }
  copy.style.boxSizing = 'border-box';
  copy.style.width = `${current.offsetWidth}px`;
  copy.style.height = `${current.offsetHeight}px`;
  const originals = [current, ...current.querySelectorAll('*')];
  const mirrors = [copy, ...copy.querySelectorAll('*')];
  const positions = originals.map((node) => [node.scrollLeft, node.scrollTop] as const);

  const outScale = direction === 'forward' ? 1.23 : 0.86;
  const inScale = direction === 'forward' ? 0.86 : 1.23;
  const exitEasing = resolveMotionEasing(motionRoles.exit.easing, current);
  const enterEasing = resolveMotionEasing(motionRoles.spatial.easing, current);
  const frame = (scale: number, opacity: number): Keyframe => ({
    scale: String(scale),
    opacity,
    transformOrigin: pivot,
  });

  return () => {
    if (!current.isConnected || !layer.isConnected || preference.matches) return;
    stopDepthTransition(layer);
    layer.append(copy);
    for (const [index, node] of mirrors.entries()) {
      const [left, top] = positions[index] ?? [0, 0];
      if (left) node.scrollLeft = left;
      if (top) node.scrollTop = top;
    }

    const exit = copy.animate([frame(1, 1), frame(outScale, 0)], {
      duration: duration * 0.45,
      easing: exitEasing,
      fill: 'both',
    });
    const enter = current.animate([frame(inScale, 0), frame(1, 1)], {
      delay: duration * 0.54,
      duration: duration * 0.46,
      easing: enterEasing,
      fill: 'backwards',
    });
    const stop = () => {
      if (running.get(layer) !== stop) return;
      running.delete(layer);
      preference.removeEventListener('change', stop);
      exit.cancel();
      enter.cancel();
      copy.remove();
    };
    running.set(layer, stop);
    preference.addEventListener('change', stop);
    void exit.finished.then(
      () => copy.remove(),
      () => undefined,
    );
    void enter.finished.then(stop, stop);
  };
}
