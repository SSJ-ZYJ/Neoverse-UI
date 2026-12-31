import { cssTimeToMilliseconds } from '../foundation/css-time.js';
import { motionRoles } from '../foundation/motion-tokens.js';
import { hasActiveDisclosure, isDisclosureManaged } from '../presence/disclosure.js';
import { ownsLocaleLayout } from '../transitions/locale-layout.js';
import { dockWidthMotionAttribute } from './dock-width-motion.js';
import { clipLayoutLabels, layoutLabelSelector, measureLayoutLabels } from './layout-label.js';
import { selectionPaint } from './selection-paint.js';

/** Choose the persistent boxes and attributes that participate in layout size motion */
export interface LayoutSizeMotionOptions {
  /** Defaults to marked controls except wrapping and Sidebar-owned navigation items. */
  readonly targets?: string;
  /** Skip matching elements and their entire subtrees, including compact labels */
  readonly exclude?: string;
  /** Replace the default `class`, `style`, `hidden`, and component sizing attributes */
  readonly attributes?: readonly string[];
  /** Animate only root attribute changes, tracking added and removed targets without motion */
  readonly rootAttributesOnly?: boolean;
  /** Override the inner text viewport selector; false skips all label discovery. */
  readonly singleLineLabels?: string | false;
}

interface Size {
  readonly inlineSize: number;
  readonly blockSize: number;
}

const defaultTargets = '[data-neoverse-size-motion]';
const defaultAttributes = [
  'class',
  'style',
  'hidden',
  'data-size',
  'data-scale',
  'data-density',
  'data-compact',
  'data-variant',
  'data-surface',
  'data-empty-state-variant',
  'data-orientation',
];
const tolerance = 0.5;
const paintProperties: Record<string, true> = {
  transform: true,
  'transform-origin': true,
  translate: true,
  rotate: true,
  scale: true,
  opacity: true,
  'pointer-events': true,
  '--neoverse-overlay-scroll-offset': true,
};
const railProperties: Record<string, true> = { top: true, left: true, width: true, height: true };
const dockLink = `[${dockWidthMotionAttribute}] > .ui-navigation-item`;

function paintProperty(name: string, rail: boolean) {
  return Object.hasOwn(paintProperties, name) || (rail && Object.hasOwn(railProperties, name));
}

function paintOnly(
  element: HTMLElement | SVGElement,
  before: CSSStyleDeclaration,
  old: string | null,
) {
  if (old === element.getAttribute('style')) return true;
  // Compare parsed declarations, not substrings: custom properties can contain
  // semicolons, and changing the order of logical and physical sizes matters.
  before.cssText = old ?? '';
  const after = element.style;
  const rail =
    element.matches('.ui-scrollbar, .ui-scrollbar__thumb, .ui-scrollbar-frame') &&
    !element.matches(defaultTargets);
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    const previous = before.item(i);
    const current = after.item(j);
    if (paintProperty(previous, rail)) {
      i++;
      continue;
    }
    if (paintProperty(current, rail)) {
      j++;
      continue;
    }
    if (
      previous !== current ||
      before.getPropertyValue(previous) !== after.getPropertyValue(current) ||
      before.getPropertyPriority(previous) !== after.getPropertyPriority(current)
    ) {
      return false;
    }
    i++;
    j++;
  }
  return true;
}

function activeDock(element: Element) {
  return (
    element.classList.contains('ui-dock') &&
    element.firstElementChild?.hasAttribute(dockWidthMotionAttribute)
  );
}

function readBorderBox(element: HTMLElement, css: CSSStyleDeclaration): Size {
  const width = Number.parseFloat(css.width);
  const height = Number.parseFloat(css.height);
  const borderBox = css.boxSizing === 'border-box';
  const horizontalInsets = borderBox
    ? 0
    : (Number.parseFloat(css.paddingLeft) || 0) +
      (Number.parseFloat(css.paddingRight) || 0) +
      (Number.parseFloat(css.borderLeftWidth) || 0) +
      (Number.parseFloat(css.borderRightWidth) || 0);
  const verticalInsets = borderBox
    ? 0
    : (Number.parseFloat(css.paddingTop) || 0) +
      (Number.parseFloat(css.paddingBottom) || 0) +
      (Number.parseFloat(css.borderTopWidth) || 0) +
      (Number.parseFloat(css.borderBottomWidth) || 0);
  return {
    inlineSize: Number.isFinite(width) ? width + horizontalInsets : element.offsetWidth,
    blockSize: Number.isFinite(height) ? height + verticalInsets : element.offsetHeight,
  };
}

/**
 * Animate natural width and height changes in a mounted group of controls.
 * ResizeObserver only caches geometry; DOM updates start the motion.
 * Call the returned function when unmounting to stop observing and release fills.
 */
export function attachLayoutSizeMotion(
  root: HTMLElement,
  {
    targets = defaultTargets,
    exclude,
    attributes,
    rootAttributesOnly = false,
    singleLineLabels = layoutLabelSelector,
  }: LayoutSizeMotionOptions = {},
): () => void {
  const owner = root.ownerDocument.defaultView;
  if (!owner?.ResizeObserver || typeof owner.Element.prototype.animate !== 'function')
    return () => undefined;
  const view = owner;

  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const automatic = targets === defaultTargets && !attributes && !rootAttributesOnly;
  // A custom selector can transfer ownership based on the style attribute itself.
  const filterPaint = automatic && !exclude?.toLowerCase().includes('style');
  let previousStyle: CSSStyleDeclaration | undefined;
  const sizes = new Map<Element, Size | undefined>();
  const active = new Map<Element, { size: Animation; labels: Animation[]; from: Keyframe }>();
  const observer = new view.ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      if (sizes.has(target) && !active.has(target)) sizes.set(target, borderBoxSize[0]);
    }
  });

  function excluded(element: Element): boolean {
    return !!exclude && element.closest(exclude) !== null;
  }

  function forget(element: Element): void {
    if (!sizes.delete(element)) return;
    cancel(element, false);
    observer.unobserve(element);
  }

  function track(element: Element, changed?: Set<HTMLElement>): void {
    // Keep these items as label owners so an outer resize cannot lock their text.
    // Sidebar rows follow the rail's native width, including inside grouped lists.
    if (
      excluded(element) ||
      (targets === defaultTargets &&
        element.matches('.ui-navigation-item') &&
        (element.matches('.ui-navigation-item--wrap') || element.closest('.ui-sidebar__nav')))
    ) {
      forget(element);
      return;
    }
    if (sizes.has(element)) {
      if (element instanceof view.HTMLElement) changed?.add(element);
      return;
    }
    // A newly opened panel can switch views before its first resize notification.
    const initial =
      rootAttributesOnly && element instanceof view.HTMLElement && element.offsetHeight > 0
        ? readBorderBox(element, view.getComputedStyle(element))
        : undefined;
    sizes.set(element, initial);
    observer.observe(element, { box: 'border-box' });
  }

  function cancel(element: Element, resumeObservation = true): void {
    const animation = active.get(element);
    if (!animation) return;
    active.delete(element);
    animation.size.cancel();
    for (const label of animation.labels) label.cancel();
    if (resumeObservation) observer.observe(element, { box: 'border-box' });
  }

  function cancelAll(): void {
    for (const element of active.keys()) cancel(element);
  }

  function animate(changed: Set<HTMLElement>): void {
    if (changed.size === 0 || reduced.matches) return;
    // Read the interrupted frame before releasing any fills. Measure every
    // natural endpoint before starting a new animation that can affect layout.
    const previous = new Map<HTMLElement, Size>();
    for (const element of changed) {
      const size = sizes.get(element);
      if (!size?.inlineSize || !size.blockSize || ownsLocaleLayout(element)) continue;
      if (automatic && (element.matches(dockLink) || activeDock(element))) {
        cancel(element);
        continue;
      }
      const running = active.get(element);
      if (!running) {
        previous.set(element, size);
        continue;
      }
      // An unlocked axis already reflects the new DOM, not the previous frame.
      const live = readBorderBox(element, view.getComputedStyle(element));
      previous.set(element, {
        inlineSize: running.from.width === undefined ? size.inlineSize : live.inlineSize,
        blockSize: running.from.height === undefined ? size.blockSize : live.blockSize,
      });
    }
    if (previous.size === 0) return;

    for (const element of previous.keys()) cancel(element);

    const style = view.getComputedStyle(root);
    const duration = cssTimeToMilliseconds(style.getPropertyValue(motionRoles.spatial.duration));
    if (!Number.isFinite(duration) || duration <= 1) return;
    const easing = style.getPropertyValue(motionRoles.spatial.easing).trim();
    const pending = [];
    for (const [element, old] of previous) {
      if (!element.offsetWidth || !element.offsetHeight) continue;
      const css = view.getComputedStyle(element);
      const { inlineSize: width, blockSize: height } = readBorderBox(element, css);
      const widthChanged = Math.abs(width - old.inlineSize) > tolerance;
      const heightChanged = Math.abs(height - old.blockSize) > tolerance;
      if (!widthChanged && !heightChanged) continue;
      const from: Keyframe = {};
      const to: Keyframe = {};
      // Keep fixed component min/max sizes from clamping the animated axis.
      // Keep subpixel geometry in layout space, even inside scaled ancestors.
      if (widthChanged) {
        const end = Number.parseFloat(css.width);
        if (Number.isFinite(end)) {
          const start = Math.max(0, end + old.inlineSize - width);
          from.width = from.minWidth = from.maxWidth = `${start}px`;
          to.width = to.minWidth = to.maxWidth = `${end}px`;
        }
      }
      if (heightChanged) {
        const end = Number.parseFloat(css.height);
        if (Number.isFinite(end)) {
          const start = Math.max(0, end + old.blockSize - height);
          from.height = from.minHeight = from.maxHeight = `${start}px`;
          to.height = to.minHeight = to.maxHeight = `${end}px`;
        }
      }
      if (from.width === undefined && from.height === undefined) continue;
      sizes.set(element, { inlineSize: width, blockSize: height });
      const viewports = measureLayoutLabels(
        element,
        singleLineLabels,
        from.width !== undefined,
        (label) => !excluded(label) && label.closest(targets) === element,
      );
      pending.push({ element, from, to, viewports });
    }
    if (pending.length === 0) return;
    const timing: KeyframeAnimationOptions = { duration, easing, fill: 'both' };
    for (const { element, from, to, viewports } of pending) {
      const labels = clipLayoutLabels(viewports, timing);
      // WAAPI owns the size while running. Intermediate frames cannot update
      // the natural-size cache, so resume observation only after releasing the fill.
      observer.unobserve(element);
      const animation = element.animate([from, to], timing);
      active.set(element, { size: animation, labels, from });
      const release = () => {
        if (active.get(element)?.size === animation) cancel(element);
      };
      void animation.finished.then(release, release);
    }
    if (typeof view.Event === 'function' && typeof root.dispatchEvent === 'function') {
      root.dispatchEvent(new view.Event('neoverse-motion-start', { bubbles: true }));
    }
  }

  function forgetRemoved(): void {
    for (const element of sizes.keys()) {
      if (!root.contains(element) || excluded(element)) forget(element);
    }
  }

  // Replacing readout text cannot detach a tracked size owner.
  function removedElement({ removedNodes }: MutationRecord): boolean {
    for (const node of removedNodes) {
      if (node instanceof view.Element) return true;
    }
    return false;
  }

  function trackMembers(records: MutationRecord[]): void {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (!(node instanceof view.Element) || !root.contains(node)) continue;
        // Custom selectors can depend on :scope or sibling relationships.
        if (targets !== defaultTargets) {
          for (const element of root.querySelectorAll(targets)) track(element);
          forgetRemoved();
          return;
        }
        if (node.matches(targets)) track(node);
        for (const child of node.querySelectorAll(targets)) track(child);
      }
    }
    if (records.some(removedElement)) forgetRemoved();
  }

  for (const element of root.querySelectorAll(targets)) track(element);
  // Keep the attribute observer on the root: streamed text and descendant
  // style changes must never interrupt a running size transition.
  const membership = rootAttributesOnly ? new view.MutationObserver(trackMembers) : undefined;
  membership?.observe(root, { childList: true, subtree: true });

  const mutations = new view.MutationObserver((records) => {
    const changed = new Set<HTMLElement>();
    if (rootAttributesOnly) {
      // Scan the group once for the whole root attribute batch.
      for (const element of root.querySelectorAll(targets)) track(element, changed);
      animate(changed);
      return;
    }
    const scanned = new Set<Element>();
    let styles: Set<Element> | undefined;
    for (const { target, type, attributeName, oldValue, addedNodes, removedNodes } of records) {
      const element = target instanceof view.Element ? target : target.parentElement;
      if (!element || !root.contains(element)) continue;
      if (type === 'attributes' && isDisclosureManaged(element)) continue;
      // A moving thumb follows the layout. Measuring its parent again here
      // would restart the parent tween from an intermediate option width.
      if (attributeName === 'style') {
        if (selectionPaint.has(element)) continue;
        if (
          filterPaint &&
          (element instanceof view.HTMLElement || element instanceof view.SVGElement)
        ) {
          // Compare the first pre-batch value with the final DOM, once per element.
          if (records.length > 1) {
            styles ??= new Set();
            if (styles.has(element)) continue;
            styles.add(element);
          }
          previousStyle ??= root.ownerDocument.createElement('div').style;
          if (paintOnly(element, previousStyle, oldValue)) continue;
        }
      }
      if (excluded(element)) {
        // A class change can transfer a running group to another motion owner.
        if (type === 'attributes' && !scanned.has(element)) {
          scanned.add(element);
          forget(element);
          if (element.firstElementChild) element.querySelectorAll(targets).forEach(forget);
        }
        continue;
      }
      let candidate = element.closest(targets);
      // The primary links drive the Dock's width. Their labels and paint
      // cannot resize an outer group, but newly mounted controls still register.
      if (automatic && candidate?.matches(dockLink)) {
        cancel(candidate);
        const dock = candidate.parentElement?.parentElement;
        if (dock && activeDock(dock)) cancel(dock);
        if (type !== 'childList' || !addedNodes.length) continue;
        candidate = null;
      }
      while (candidate && root.contains(candidate)) {
        if (!hasActiveDisclosure(candidate)) track(candidate, changed);
        candidate = candidate.parentElement?.closest(targets) ?? null;
      }
      if (
        element.firstElementChild &&
        !scanned.has(element) &&
        (type === 'attributes' || addedNodes.length > 0 || removedNodes.length > 0)
      ) {
        scanned.add(element);
        element.querySelectorAll(targets).forEach((child) => {
          if (!hasActiveDisclosure(child)) track(child, changed);
        });
      }
    }
    if (records.some(removedElement)) forgetRemoved();
    animate(changed);
  });
  mutations.observe(root, {
    subtree: !rootAttributesOnly,
    childList: !rootAttributesOnly,
    characterData: !rootAttributesOnly,
    attributes: true,
    attributeFilter: attributes ? [...attributes] : defaultAttributes,
    attributeOldValue: filterPaint,
  });
  view.addEventListener('resize', cancelAll);
  reduced.addEventListener('change', cancelAll);

  return () => {
    mutations.disconnect();
    membership?.disconnect();
    observer.disconnect();
    view.removeEventListener('resize', cancelAll);
    reduced.removeEventListener('change', cancelAll);
    for (const element of active.keys()) cancel(element, false);
    sizes.clear();
  };
}
