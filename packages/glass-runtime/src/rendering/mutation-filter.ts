import { motionStaticSelector } from '../motion-tracking.js';
import { occluderSelector } from './occlusion.js';
import { glassSelector, materialModeAttribute } from './style-resolution.js';

export const glassRendererAttribute = 'data-neoverse-glass-renderer';
export const appearanceCaptureAttribute = 'data-neoverse-theme-view-transitioning';

export const glassMutationAttributes = [
  'class',
  'style',
  'hidden',
  'open',
  'data-theme',
  materialModeAttribute,
  'data-presentation',
  'data-surface',
  glassRendererAttribute,
  appearanceCaptureAttribute,
  'data-neoverse-glass-edge-pass',
  'data-neoverse-glass-edge-pass-active',
  'data-neoverse-glass-occluder',
  'data-neoverse-glass-nesting',
  'data-neoverse-tooltip-surface',
  'data-neoverse-view-transitioning',
  'data-neoverse-view-transitioning-item',
  'colspan',
  'rowspan',
  'span',
] as const;

// Attribute changes outside a Glass surface, its occluders and its ancestors
// cannot move or restyle an edge. Typewriters and scrollbar thumbs emit
// thousands of style mutations per second from exactly that region.
const sceneRelevantAttributes = new Set<string>([
  materialModeAttribute,
  'data-theme',
  'open',
  'data-presentation',
  'data-surface',
  glassRendererAttribute,
  appearanceCaptureAttribute,
  'data-neoverse-glass-edge-pass',
  'data-neoverse-glass-edge-pass-active',
  'data-neoverse-glass-occluder',
  'data-neoverse-glass-nesting',
  'data-neoverse-tooltip-surface',
  'data-neoverse-view-transitioning',
  'data-neoverse-view-transitioning-item',
  'colspan',
  'rowspan',
  'span',
  'hidden',
]);

export interface SceneMutationContext {
  ownerDocument: Document | undefined;
  canvas: HTMLCanvasElement | undefined;
  chromaCanvas: HTMLCanvasElement | undefined;
  colorProbe: HTMLElement | undefined;
  observedGlassElements: ReadonlySet<HTMLElement>;
}

export const isDecorativeMotionMutation = (record: MutationRecord): boolean => {
  const target = record.target;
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
    (target as Element).closest(motionStaticSelector) !== null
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
    element?.hasAttribute('data-neoverse-glass-projection') ||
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
  if (sceneRelevantAttributes.has(name)) return true;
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
  return false;
};

export const isRelevantScrollTarget = (
  event: Event | undefined,
  ownerDocument: Document | undefined,
  canvas: HTMLCanvasElement | undefined,
): boolean => {
  const target = event?.target;
  const isRootScroll =
    event === undefined ||
    target === null ||
    target === ownerDocument ||
    target === ownerDocument?.documentElement ||
    target === ownerDocument?.body ||
    target === ownerDocument?.defaultView;

  // The compositor already moves a local plane with the entire document.
  // Nested scrollports can still move a surface relative to that plane.
  if (isRootScroll) return !canvas || canvas.parentElement === ownerDocument?.body;
  if (!target || typeof (target as Element).matches !== 'function') return true;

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
    element.querySelector(occluderSelector) !== null
  );
};
