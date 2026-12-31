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
  scrollRevision: number;
  occluders: Occluder[];
  inlineStyle: string;
  bounded: boolean;
}

type TrackedSurface = OcclusionCandidate & { transformed?: boolean; isolated?: boolean };

// Sweep the already sorted visible boxes. A long list (even beside a fixed
// sidebar) needs no per-rim candidate scan. Leave dense bands to the normal
// collector rather than comparing every pair here as well.
function markIsolated(sorted: readonly TrackedSurface[]): void {
  const active: TrackedSurface[] = [];
  for (const surface of sorted) {
    const rect = surface.rect;
    let count = 0;
    surface.isolated = true;
    for (const other of active) {
      if (other.rect.bottom <= rect.top) continue;
      active[count++] = other;
      if (other.rect.left < rect.right && rect.left < other.rect.right) {
        other.isolated = false;
        surface.isolated = false;
      }
    }
    if (count >= 32) {
      for (const other of active) other.isolated = false;
      surface.isolated = false;
      return;
    }
    active.length = count;
    active.push(surface);
  }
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
  private scrollRevision = 0;
  private visibleCandidates: readonly OcclusionCandidate[] | undefined;
  private motion = false;
  private boundsPending = false;
  private surfaces = new Map<Element, TrackedSurface>();

  public clear(): void {
    this.entries = new WeakMap();
    this.surfaces.clear();
    this.visibleCandidates = undefined;
    this.bounds.clear();
  }

  public scrolled(event: Event | undefined, view: Window | undefined): boolean {
    if (
      (event?.target as Node | null)?.nodeType !== 1 &&
      view?.scrollX === this.scrollX &&
      view.scrollY === this.scrollY
    ) {
      return false;
    }
    // Even a stationary edge may acquire an ordinary, untracked cover.
    // Recheck reach, but keep the baseline established on the last mutation.
    this.scrollRevision++;
    return true;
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
    visibleCandidates: readonly OcclusionCandidate[],
  ): DOMRect[] {
    this.motion = motion;
    this.visibleCandidates = visibleCandidates;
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

  private isolated(element: HTMLElement, bounds: DOMRect): boolean {
    if (this.visibleCandidates) {
      markIsolated(this.visibleCandidates);
      this.visibleCandidates = undefined;
    }
    const surface = this.surfaces.get(element);
    // A derived contour (such as a table's outer box) may extend beyond
    // the candidate that participated in the sweep.
    return (
      surface?.isolated === true &&
      surface.rect.left <= bounds.left &&
      surface.rect.top <= bounds.top &&
      surface.rect.right >= bounds.right &&
      surface.rect.bottom >= bounds.bottom
    );
  }

  private probe(element: HTMLElement, bounds: DOMRect, revision: number, getStyle: StyleGetter) {
    if (this.boundsPending) {
      this.bounds.begin(
        element.ownerDocument,
        revision,
        this.scrollRevision,
        this.motion,
        getStyle,
      );
      this.boundsPending = false;
    }
    return this.bounds.probe(element, bounds, this.surfaces, getStyle);
  }

  public canRetain(
    element: HTMLElement,
    rect: DOMRect,
    revision: number,
    getStyle: StyleGetter,
  ): boolean {
    const cached = this.entries.get(element);
    return (
      !!cached &&
      cached.revision === revision &&
      !cached.occluders.length &&
      cached.signature === `${rect.left}:${rect.top}:${rect.width}:${rect.height}` &&
      this.isolated(element, rect) &&
      (!!element.closest(surfaceOcclusionSelector) ||
        this.probe(element, rect, revision, getStyle) === 'clear')
    );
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
    const scrolled = cached?.scrollRevision !== this.scrollRevision;
    if (
      !this.motion &&
      !scrolled &&
      cached?.signature === signature &&
      cached.revision === revision &&
      !this.changedOverlaps(bounds, changed)
    ) {
      return cached.occluders;
    }

    const declared = element.closest(surfaceOcclusionSelector) !== null;
    const probe = declared ? 'clear' : this.probe(element, bounds, revision, getStyle);
    // A settled layout or page transition can change paint order independently
    // of every measured box. Re-establish the baseline on that revision.
    const onlyTracked =
      declared ||
      (probe === 'clear' &&
        cached !== undefined &&
        (scrolled
          ? cached.revision === revision
          : cached.occluders.length === 0 && (this.motion || cached.revision === revision)));
    let occluders: Occluder[];
    if (onlyTracked && this.isolated(element, bounds)) {
      occluders = cached?.occluders.length === 0 ? cached.occluders : [];
    } else {
      occluders = compute(onlyTracked, Array.isArray(probe) ? probe : undefined);
    }
    // Descendants that can paint outside the moving surface need a full probe.
    const style = getStyle(element);
    const bounded =
      element.childElementCount === 0 ||
      (style.overflow === 'hidden' && isContainingBlockForFixed(style));
    this.entries.set(element, {
      signature,
      revision,
      scrollRevision: this.scrollRevision,
      occluders,
      inlineStyle: element.getAttribute('style') ?? '',
      bounded,
    });
    return occluders;
  }
}
