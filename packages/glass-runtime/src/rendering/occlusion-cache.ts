import { isContainingBlockForFixed } from '../overflow-clip.js';
import type { StyleGetter } from '../surface-geometry.js';
import {
  isVisibleOccluder,
  type Occluder,
  type OcclusionCandidate,
  surfaceOcclusionSelector,
} from './occlusion.js';
import { OcclusionBounds } from './occlusion-bounds.js';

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
  private entries = new WeakMap<HTMLElement, OcclusionCacheEntry>();
  private readonly bounds = new OcclusionBounds();
  public readonly covers = new WeakSet<Element>();
  private scrollX = 0;
  private scrollY = 0;
  private motion = false;
  private boundsPending = false;
  private surfaces = new Map<Element, OcclusionCandidate & { transformed?: boolean }>();

  public clear(): void {
    this.entries = new WeakMap();
    this.surfaces.clear();
    this.bounds.clear();
  }

  public scrolled(event: Event | undefined, view: Window | undefined): boolean {
    return (
      (event?.target as Node | null)?.nodeType === 1 ||
      view?.scrollX !== this.scrollX ||
      view.scrollY !== this.scrollY
    );
  }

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
    document: Document,
    motion: boolean,
  ): DOMRect[] {
    this.motion = motion;
    this.scrollX = document.defaultView?.scrollX ?? 0;
    this.scrollY = document.defaultView?.scrollY ?? 0;
    this.boundsPending = true;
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

  private changedOverlaps(bounds: DOMRect, changed: readonly DOMRect[]): boolean {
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
    bounds: DOMRect,
    changed: readonly DOMRect[],
    revision: number,
    getStyle: StyleGetter,
    compute: (onlyTracked: boolean, intersection?: [number, number]) => Occluder[],
  ): Occluder[] {
    const signature = `${bounds.left}:${bounds.top}:${bounds.width}:${bounds.height}`;
    const cached = this.entries.get(element);
    if (
      !this.motion &&
      cached?.signature === signature &&
      cached.revision === revision &&
      !this.changedOverlaps(bounds, changed)
    ) {
      return cached.occluders;
    }

    const declared = element.closest(surfaceOcclusionSelector) !== null;
    if (!declared && this.boundsPending) {
      this.bounds.begin(element.ownerDocument, revision, this.motion, getStyle);
      this.boundsPending = false;
    }
    const probe = declared ? 'clear' : this.bounds.probe(element, bounds, this.surfaces, getStyle);
    // A settled layout or page transition can change paint order independently
    // of every measured box. Re-establish the baseline on that revision.
    const onlyTracked =
      declared ||
      (probe === 'clear' &&
        cached?.occluders.length === 0 &&
        (this.motion || cached.revision === revision));
    const occluders = compute(onlyTracked, Array.isArray(probe) ? probe : undefined);
    // Descendants that can paint outside the moving surface need a full probe.
    const style = getStyle(element);
    const bounded =
      element.childElementCount === 0 ||
      (style.overflow === 'hidden' && isContainingBlockForFixed(style));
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
