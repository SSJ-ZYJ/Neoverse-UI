import type { OcclusionCandidate } from './occlusion.js';
import { isHiddenDisclosureContent } from './style-resolution.js';
import type { WebGLPassResources } from './webgl-surface-pass.js';

/** Normalizes `GlassSuspendOptions.exclude` into a deduplicated list of elements. */
export const normalizeExcludedElements = (
  exclude?: Element | readonly Element[] | null,
): readonly Element[] => {
  if (!exclude) return [];
  const raw =
    typeof (exclude as Element).nodeType === 'number'
      ? [exclude as Element]
      : (exclude as readonly Element[]);
  const unique: Element[] = [];
  for (const element of raw) {
    if (element && !unique.includes(element)) unique.push(element);
  }
  return unique;
};

/** Returns true when `element` is one of `excluded` or descends from any of them. */
export const isInsideExcluded = (element: Element, excluded: readonly Element[]): boolean => {
  for (const root of excluded) {
    if (element === root || root.contains(element)) return true;
  }
  return false;
};

/** Compares two normalized element arrays by reference and order. */
export const sameElementList = (first: readonly Element[], second: readonly Element[]): boolean =>
  first.length === second.length && first.every((element, index) => element === second[index]);

/** Queries Glass and occluder candidates while omitting subtrees excluded during suspension. */
export const querySurfaceCandidates = (
  ownerDocument: Document,
  selector: string,
  excluded: readonly Element[],
): OcclusionCandidate[] => {
  const candidates: OcclusionCandidate[] = [];
  for (const element of ownerDocument.querySelectorAll<HTMLElement>(selector)) {
    if (excluded.length > 0 && isInsideExcluded(element, excluded)) continue;
    if (isHiddenDisclosureContent(element)) continue;
    candidates.push({ element, rect: element.getBoundingClientRect() });
  }
  return candidates;
};

/** Clears both the main WebGL edge framebuffer and the optional light-mode chroma canvas. */
export const clearGlassCanvases = (
  resources: WebGLPassResources,
  chromaCanvas?: HTMLCanvasElement,
  chromaContext?: CanvasRenderingContext2D,
): void => {
  const { gl } = resources;
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (chromaCanvas && chromaContext) {
    chromaContext.resetTransform?.();
    chromaContext.clearRect(0, 0, chromaCanvas.width, chromaCanvas.height);
  }
};
