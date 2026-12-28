import type { StyleGetter } from '../surface-geometry.js';
import { isVisibleOccluder, type Occluder, type OcclusionCandidate } from './occlusion.js';

interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface OcclusionCacheEntry {
  signature: string;
  revision: number;
  occluders: Occluder[];
}

/** Occlusion depends on the surface box, the boxes of the surfaces that can
 * overlap it, and stacking/visibility mutations. Re-probing every point on
 * every animation frame made a Playground refresh cost seconds in WebKit. */
export class OcclusionCache {
  private readonly entries = new WeakMap<HTMLElement, OcclusionCacheEntry>();
  private surfaces = new Map<Element, OcclusionCandidate>();

  public updateSurfaceRects(
    candidates: readonly OcclusionCandidate[],
    getStyle: StyleGetter,
  ): DOMRect[] {
    const changed: DOMRect[] = [];
    const next = new Map<Element, OcclusionCandidate>();
    let remaining = this.surfaces.size;
    for (const candidate of candidates) {
      const { element, rect } = candidate;
      // CSS fades can cross zero without a mutation or a geometry change.
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        element.hasAttribute('data-neoverse-glass-occluder')
      ) {
        isVisibleOccluder(candidate, getStyle);
      }
      next.set(element, candidate);
      const previous = this.surfaces.get(element);
      if (previous) remaining--;
      if (
        !previous ||
        previous.rect.left !== rect.left ||
        previous.rect.top !== rect.top ||
        previous.rect.width !== rect.width ||
        previous.rect.height !== rect.height
      ) {
        if (previous) changed.push(previous.rect);
        changed.push(rect);
      } else if (candidate.visible !== undefined && candidate.visible !== previous.visible) {
        changed.push(rect);
      }
    }
    if (remaining > 0) {
      for (const [element, previous] of this.surfaces) {
        if (!next.has(element)) changed.push(previous.rect);
      }
    }
    this.surfaces = next;
    return changed;
  }

  private changedOverlaps(bounds: Bounds, changed: readonly DOMRect[]): boolean {
    for (const rect of changed) {
      if (
        rect.left < bounds.left + bounds.width &&
        bounds.left < rect.left + rect.width &&
        rect.top < bounds.top + bounds.height &&
        bounds.top < rect.top + rect.height
      ) {
        return true;
      }
    }
    return false;
  }

  public collect(
    element: HTMLElement,
    bounds: Bounds,
    changed: readonly DOMRect[],
    revision: number,
    compute: () => Occluder[],
  ): Occluder[] {
    const signature = `${bounds.left}:${bounds.top}:${bounds.width}:${bounds.height}`;
    const cached = this.entries.get(element);
    if (
      cached?.signature === signature &&
      cached.revision === revision &&
      !this.changedOverlaps(bounds, changed)
    ) {
      return cached.occluders;
    }

    const occluders = compute();
    this.entries.set(element, { signature, revision, occluders });
    return occluders;
  }
}
