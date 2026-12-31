import { animationIsActive, visualOnlyProperties } from '../motion-tracking.js';
import { isContainingBlockForFixed } from '../overflow-clip.js';
import type { StyleGetter } from '../surface-geometry.js';
import type { OcclusionCandidate } from './occlusion.js';

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const overlaps = (a: Bounds, b: Bounds): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// An expensive or ambiguous branch costs at most the normal browser probes.
// Share the budget across all surfaces, including projected scroll planes.
const branchLimit = 64;
const liveBudget = 96;
const discoveryBudget = 256;

function positionedLayer(style: CSSStyleDeclaration): boolean {
  return (
    style.position !== '' &&
    style.position !== 'static' &&
    style.display !== 'contents' &&
    style.zIndex !== '' &&
    style.zIndex !== 'auto'
  );
}

// Keep geometry outside known motion roots only. Unbounded layout motion,
// even on a plain sibling, requires live checks.
function movingBranches(document: Document, getStyle: StyleGetter): Set<Element> | undefined {
  const branches = new Set<Element>();
  for (const animation of document.getAnimations?.() ?? []) {
    if (!animationIsActive(animation)) continue;
    const effect = animation.effect;
    if (!effect || !('getKeyframes' in effect)) return;
    const keyframes = effect as KeyframeEffect;
    let target = keyframes.target;
    if (keyframes.pseudoElement?.startsWith('::view-transition')) continue;
    if (!target || keyframes.pseudoElement) return;
    for (const frame of keyframes.getKeyframes()) {
      for (const key in frame) {
        if (visualOnlyProperties.has(key)) continue;
        if (key !== 'width' && key !== 'height') return;
        // A fixed container is out of flow. Its size animation may still
        // move any sibling inside the container, not just the animated node.
        while (target && getStyle(target).position !== 'fixed') target = target.parentElement;
        if (!target) return;
      }
    }
    branches.add(target);
  }
  return branches.size ? branches : undefined;
}

/** Bound ordinary sibling paint outside a moving surface without assuming it fills the page */
export class OcclusionBounds {
  private remaining = 0;
  private revision = -1;
  private scrollRevision = -1;
  private readonly siblings = new Map<Element, Element[] | null>();
  private moving: Set<Element> | undefined;
  private stable = new WeakMap<Element, Bounds | null>();
  private readonly shadowHosts = new WeakSet<Element>();
  private readonly live = new Map<Element, Bounds | null>();

  public clear(): void {
    this.siblings.clear();
    this.live.clear();
    this.moving = undefined;
    this.stable = new WeakMap();
  }

  public begin(
    document: Document,
    revision: number,
    scrollRevision: number,
    motion: boolean,
    getStyle: StyleGetter,
  ): void {
    const moving = motion ? movingBranches(document, getStyle) : undefined;
    // Scroll moves even branches outside the active animation roots.
    let reuse =
      !!moving &&
      !!this.moving &&
      this.revision === revision &&
      this.scrollRevision === scrollRevision;
    if (this.moving) {
      for (const branch of this.moving) {
        if (reuse && moving?.has(branch)) continue;
        this.stable = new WeakMap();
        reuse = false;
        break;
      }
    }
    this.remaining = reuse ? liveBudget : discoveryBudget;
    this.scrollRevision = scrollRevision;
    this.siblings.clear();
    this.live.clear();
    this.moving = moving;
    this.revision = revision;
  }

  // A newly animated element may be inside a branch we previously rejected.
  // Forget its resting bounds as well, so the final settled frame is fresh.
  private cacheFor(node: Element) {
    if (!this.moving || this.shadowHosts.has(node)) return this.live;
    for (const moving of this.moving) {
      if (moving.contains(node) || node.contains(moving)) {
        this.stable.delete(node);
        return this.live;
      }
    }
    return this.stable;
  }

  // A sibling can have zero area and still paint a positioned grandchild far
  // outside it. A union is only a rejection test; it never decides paint order.
  private reach(
    node: Element,
    tracked: ReadonlyMap<Element, OcclusionCandidate>,
    getStyle: StyleGetter,
    target: DOMRect,
    inShadow = false,
  ): Bounds | null | undefined {
    const cache = inShadow ? this.live : this.cacheFor(node);
    const known = cache.get(node);
    if (known !== undefined) return known;
    if (--this.remaining < 0 || node.localName === 'table') return;
    const surface = tracked.get(node);
    const rect = surface?.rect ?? node.getBoundingClientRect();
    const intersects = overlaps(rect, target);
    // A disjoint box can safely overestimate its reach. Read styles only
    // when a clip can prune descendants or the box could cover this target.
    const style =
      inShadow || intersects || !rect.width || !rect.height ? getStyle(node) : undefined;
    if (style?.display === 'none' || style?.opacity === '0') {
      cache.set(node, null);
      return null;
    }
    if (
      style?.overflowX === 'hidden' &&
      style.overflowY === 'hidden' &&
      isContainingBlockForFixed(style)
    ) {
      cache.set(node, rect);
      return rect;
    }

    if (node.childElementCount > branchLimit) return;
    let bounds: Bounds | null =
      !surface && rect.width && rect.height && style?.pointerEvents !== 'none' ? rect : null;
    // Document observers cannot invalidate an open shadow tree. Include both
    // its own and slotted boxes, but never reuse this branch across frames.
    const shadow = node.shadowRoot;
    if (shadow && !this.shadowHosts.has(node)) {
      for (let host: Element | null = node; host; host = host.parentElement) {
        this.shadowHosts.add(host);
        this.stable.delete(host);
      }
    }
    for (let tree: ParentNode | null = node; tree; tree = tree === node ? shadow : null) {
      for (let child = tree.firstElementChild; child; child = child.nextElementSibling) {
        const box = this.reach(child, tracked, getStyle, target, inShadow || !!shadow);
        if (box === undefined) return;
        if (!box) continue;
        if (!bounds) bounds = box;
        else if (
          box.left < bounds.left ||
          box.top < bounds.top ||
          box.right > bounds.right ||
          box.bottom > bounds.bottom
        ) {
          bounds = {
            left: Math.min(bounds.left, box.left),
            top: Math.min(bounds.top, box.top),
            right: Math.max(bounds.right, box.right),
            bottom: Math.max(bounds.bottom, box.bottom),
          };
        }
      }
    }
    if (!this.shadowHosts.has(node) || cache === this.live) cache.set(node, bounds);
    return bounds;
  }

  // Tracked leaves are already measured for the intersection probes. Remove
  // them once per parent, before applying the ordinary branch budget, so a
  // long list does not force full probes or a sibling walk per visible row.
  private ordinaryBranches(parent: Element, tracked: ReadonlyMap<Element, OcclusionCandidate>) {
    const known = this.siblings.get(parent);
    if (known !== undefined) return known;
    if (parent.childElementCount > branchLimit + tracked.size) return null;
    const nodes: Element[] = [];
    for (let node = parent.firstElementChild; node; node = node.nextElementSibling) {
      if (
        tracked.has(node) &&
        !node.childElementCount &&
        !node.shadowRoot &&
        node.localName !== 'table'
      ) {
        continue;
      }
      if (nodes.length === branchLimit) {
        this.siblings.set(parent, null);
        return null;
      }
      nodes.push(node);
    }
    this.siblings.set(parent, nodes);
    return nodes;
  }

  public probe(
    element: Element,
    rect: DOMRect,
    tracked: ReadonlyMap<Element, OcclusionCandidate>,
    getStyle: StyleGetter,
  ): 'clear' | 'unknown' | [number, number] {
    const body = element.ownerDocument.body;
    for (let branch = element; branch !== body; ) {
      const parent = branch.parentElement;
      if (!parent) return 'unknown';
      const siblings = this.ordinaryBranches(parent, tracked);
      if (!siblings) return 'unknown';
      const front = getStyle(branch);
      const positioned = positionedLayer(front);
      for (const node of siblings) {
        if (node === branch) continue;
        // Only compare sibling stacking contexts. A child cannot escape a
        // lower context, even if it paints beyond its parent's border box.
        if (positioned) {
          const back = getStyle(node);
          const level = back.zIndex === 'auto' ? 0 : Number(back.zIndex);
          if (
            (positionedLayer(back) ||
              (back.isolation === 'isolate' && back.display !== 'contents')) &&
            (Number(front.zIndex) > level ||
              (Number(front.zIndex) === level &&
                front.order === back.order &&
                (node.compareDocumentPosition(branch) & node.DOCUMENT_POSITION_FOLLOWING) !== 0))
          )
            continue;
        }
        const bounds = this.reach(node, tracked, getStyle, rect);
        if (bounds === undefined) return 'unknown';
        if (bounds && overlaps(bounds, rect)) {
          // A narrow cover can cross the rim between the five grid points.
          // Its intersection is a probe, never an inferred mask.
          const left = Math.max(bounds.left, rect.left);
          const right = Math.min(bounds.right, rect.right);
          const top = Math.max(bounds.top, rect.top);
          const bottom = Math.min(bounds.bottom, rect.bottom);
          if (
            (left === rect.left ||
              right === rect.right ||
              top === rect.top ||
              bottom === rect.bottom) &&
            (right - left < rect.width || bottom - top < rect.height)
          ) {
            return [(left + right) / 2, (top + bottom) / 2];
          }
          return 'unknown';
        }
      }
      branch = parent;
    }
    return 'clear';
  }
}
