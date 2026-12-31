import { motionStaticSelector } from '../motion-tracking.js';
import { longTableScrollingAttribute } from './long-table-sampling.js';
import { occluderSelector } from './occlusion.js';
import { glassSelector, materialModeAttribute } from './style-resolution.js';

export const glassRendererAttribute = 'data-neoverse-glass-renderer';
export const appearanceCaptureAttribute = 'data-neoverse-theme-view-transitioning';

export interface SceneMutationContext {
  ownerDocument: Document | undefined;
  canvas: HTMLCanvasElement | undefined;
  chromaCanvas: HTMLCanvasElement | undefined;
  colorProbe: HTMLElement | undefined;
  observedGlassElements: ReadonlySet<HTMLElement>;
  previousCover: (element: Element) => boolean;
}

// Once the port overflows, changing one edge only animates its existing mask.
// Gaining or losing the entire mask can instead change the projection owner.
export function scrollFadeTarget(record: MutationRecord): HTMLElement | undefined {
  const name = record.attributeName;
  if (name !== 'data-neoverse-scrolled' && name !== 'data-neoverse-scroll-below') return;
  const target = record.target as HTMLElement;
  if (!target.classList.contains('ui-scroll-top__viewport')) return;
  const opposite =
    name === 'data-neoverse-scrolled' ? 'data-neoverse-scroll-below' : 'data-neoverse-scrolled';
  // A jump can swap both attributes at once. A plain list never owns a rim,
  // even when neither edge was previously visible.
  if (target.hasAttribute(opposite) || !target.querySelector(glassSelector)) return target;
}

export const isDecorativeMotionMutation = (record: MutationRecord): boolean => {
  if (record.attributeName === longTableScrollingAttribute) return true;
  const target = record.target;
  if (record.type === 'characterData') {
    return Boolean(
      target.parentElement?.closest(`[data-neoverse-static-readout], ${motionStaticSelector}`),
    );
  }
  if (
    record.type === 'childList' &&
    target.nodeType === 1 &&
    (target as Element).matches('[data-neoverse-static-readout]')
  ) {
    // Opt-in is limited to text replacement in a fixed-size readout.
    // Structural changes and attribute changes still invalidate the scene.
    const nodes = [...record.addedNodes, ...record.removedNodes];
    if (nodes.length > 0 && nodes.every((node) => node.nodeType === 3)) return true;
  }
  return (
    record.attributeName !== materialModeAttribute &&
    target.nodeType === 1 &&
    ((target as Element).hasAttribute('data-neoverse-glass-projection') ||
      (target as Element).closest(motionStaticSelector) !== null)
  );
};

/** Decorative attribute churn cannot change edge geometry; only scene-bearing
 * mutations raise the revision and schedule a repaint. */
export const isSceneMutation = (record: MutationRecord, context: SceneMutationContext): boolean => {
  const target = record.target;
  const element = target.nodeType === 1 ? (target as Element) : undefined;
  if (
    target === context.colorProbe ||
    target === context.canvas ||
    target === context.chromaCanvas ||
    scrollFadeTarget(record) ||
    (record.attributeName === glassRendererAttribute &&
      element === context.ownerDocument?.documentElement) ||
    element?.closest('[data-neoverse-particle-capture]') ||
    isDecorativeMotionMutation(record)
  ) {
    return false;
  }
  if (record.type === 'childList') {
    // The renderer's own canvases and probe appear and disappear with the
    // optics; they never change the scene that needs an edge pass.
    const owned = Array.from(record.addedNodes).concat(Array.from(record.removedNodes));
    if (
      owned.length > 0 &&
      owned.every(
        (node) =>
          node === context.canvas ||
          node === context.chromaCanvas ||
          node === context.colorProbe ||
          (node.nodeType === 1 && (node as Element).hasAttribute('data-neoverse-glass-projection')),
      )
    ) {
      return false;
    }
  }
  if (record.type !== 'attributes') return true;
  const name = record.attributeName ?? '';
  if (name !== 'class' && name !== 'style') return true;
  if (element === undefined || element === context.ownerDocument?.documentElement) return true;
  if (element.matches?.(glassSelector) || element.closest(glassSelector)) return true;
  if (element.matches?.(occluderSelector) || element.closest(occluderSelector)) return true;
  // An ancestor can move or resize a surface without changing its attributes.
  if (element.querySelector?.(glassSelector)) return true;
  // A class removal can erase the old selector match on a surface (or on
  // its prose ancestor) before the observer sees the mutation.
  if (name === 'class') {
    for (const surface of context.observedGlassElements) {
      if (element.contains(surface)) return true;
    }
  }
  // An unrelated sibling can become an overlay, lose its box or restack
  // without changing a single Glass rectangle.
  return (
    element.childElementCount > 0 ||
    context.previousCover(element) ||
    element.getBoundingClientRect().width > 0
  );
};

// Window proxies and their underlying event targets need not be identical.
// Only a non-root Element can represent an independently scrolling port.
export function isDocumentScroll(target: EventTarget | null | undefined, doc?: Document): boolean {
  return (
    (target as Node | null)?.nodeType !== 1 ||
    target === doc?.documentElement ||
    target === doc?.body
  );
}

export const isRelevantScrollTarget = (
  event: Event | undefined,
  ownerDocument: Document | undefined,
  canvas: HTMLCanvasElement | undefined,
): boolean => {
  const target = event?.target;
  // The compositor already moves a local plane with the entire document.
  // Nested scrollports can still move a surface relative to that plane.
  if (isDocumentScroll(target, ownerDocument))
    return !canvas || canvas.parentElement === ownerDocument?.body;

  const element = target as Element;
  // A relevant nested scroll can also move an ancestor clip independently of the rim.
  // A scrollport nested inside a Glass surface cannot move that surface's
  // perimeter. Only repaint when the scrolled element is itself a Glass or
  // occluder element, or when its content contains one whose rect can move
  // with the scroll. Sidebar content scrolling inside a Glass panel otherwise
  // repaints every stationary rim above it and makes the fixed edge canvas
  // flash during rapid wheel or trackpad gestures.
  return (
    element.matches(glassSelector) ||
    element.matches(occluderSelector) ||
    element.querySelector(glassSelector) !== null ||
    element.querySelector(occluderSelector) !== null ||
    (!element.closest(glassSelector) && element.childElementCount > 0)
  );
};
