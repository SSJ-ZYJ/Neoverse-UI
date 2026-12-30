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
  inlineStyle: string;
  bounded: boolean;
}

// Only recognize ordinary numeric CSS transforms. Custom or compound edits
// must still invalidate paint order across the document.
const transformDeclaration = /(^|;)\s*(?:transform|translate|rotate|scale):[-+.,%()\w ]+(?=;|$)/g;

/** Occlusion depends on the surface box, the boxes of the surfaces that can
 * overlap it, and stacking/visibility mutations. Re-probing every point on
 * every animation frame made a Playground refresh cost seconds in WebKit. */
export class OcclusionCache {
  private readonly entries = new WeakMap<HTMLElement, OcclusionCacheEntry>();
  private surfaces = new Map<Element, OcclusionCandidate & { transformed?: boolean }>();

  /** A transform changes paint inside the old and new boxes, not sibling layout. */
  public invalidateTransform(record: MutationRecord): boolean {
    if (record.attributeName !== 'style') return false;
    const element = record.target as HTMLElement;
    const previous = this.surfaces.get(element);
    const cached = this.entries.get(element);
    if (!previous || !cached?.bounded) return false;
    const next = element.getAttribute('style') ?? '';
    // A throttled frame may coalesce a movement and its reversal.
    if (
      next !== cached.inlineStyle &&
      next.replace(transformDeclaration, '') !==
        cached.inlineStyle.replace(transformDeclaration, '')
    ) {
      return false;
    }
    // A rotation can leave the axis-aligned bounds unchanged.
    previous.transformed = true;
    return true;
  }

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
      } else if (
        previous.transformed ||
        (candidate.visible !== undefined && candidate.visible !== previous.visible)
      ) {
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
    getStyle: StyleGetter,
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
    // Descendants that can paint outside the moving surface need a full probe.
    const overflow = getStyle(element).overflow;
    const bounded = element.childElementCount === 0 || overflow === 'hidden' || overflow === 'clip';
    this.entries.set(element, {
      signature,
      revision,
      occluders,
      inlineStyle: element.getAttribute('style') ?? '',
      bounded,
    });
    return occluders;
  }
}
