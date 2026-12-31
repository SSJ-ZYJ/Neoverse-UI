export const motionWakeEventName = 'neoverse-motion-start';

// Decorative indicators confined inside their own surface never move an edge
// or occlude another surface.
export const motionStaticSelector = [
  '.ui-control-surface__indicator',
  '.ui-navigation-item__indicator',
  '.ui-tabs__indicator',
  '.ui-pagination__indicator',
  // Local rails fade over a reserved gutter, not over a Glass perimeter.
  '.ui-scrollbar[data-scrollbar-scope="container"]',
  // ScrollTimeline stays running between scroll events, even on an idle page.
  '.ui-scrollbar__thumb',
  '.ui-segmented-control__slider',
  '.ui-slider__fill',
  '.ui-slider__input',
  '.ui-slider__readout',
].join(', ');

const staticTransitionProperty =
  /^(?:color|box-shadow|text-shadow|fill|stroke|stroke-dashoffset|stroke-dasharray|caret-color|accent-color|text-decoration-color|background-position(?:-[xy])?|.+?-color)$/i;

const staticKeyframeProperties = new Set([
  'offset',
  'computedOffset',
  'easing',
  'composite',
  'backgroundPosition',
  'backgroundPositionX',
  'backgroundPositionY',
  'background-position',
  'background-position-x',
  'background-position-y',
  'color',
  'backgroundColor',
  'background-color',
  'borderColor',
  'border-color',
  'borderTopColor',
  'border-top-color',
  'borderRightColor',
  'border-right-color',
  'borderBottomColor',
  'border-bottom-color',
  'borderLeftColor',
  'border-left-color',
  'outlineColor',
  'outline-color',
  'caretColor',
  'caret-color',
  'accentColor',
  'accent-color',
  'textDecorationColor',
  'text-decoration-color',
  'boxShadow',
  'box-shadow',
  'textShadow',
  'text-shadow',
  'fill',
  'stroke',
  'strokeDashoffset',
  'stroke-dashoffset',
  'strokeDasharray',
  'stroke-dasharray',
]);

export const visualOnlyProperties = new Set([
  ...staticKeyframeProperties,
  'transform',
  'translate',
  'rotate',
  'scale',
  'opacity',
  'filter',
  'clipPath',
  'clip-path',
  'visibility',
]);

// The target box alone cannot bound overflowing descendants. Inspect a bounded
// subtree and fall back to live rendering when its reach is too costly to prove.
export class MotionBounds {
  private readonly surfaces = new Map<Element, DOMRect>();
  private readonly overlaps = new Map<Element, boolean>();

  public constructor(elements: ReadonlySet<Element>) {
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      if (rect.width && rect.height) this.surfaces.set(element, rect);
    }
  }

  public reachesGlass(target: Element, wasCover?: (element: Element) => boolean): boolean {
    const cached = this.overlaps.get(target);
    if (cached !== undefined && (!wasCover || cached)) return cached;
    let remaining = 96;
    const reaches = (node: Element): boolean => {
      if (--remaining < 0 || wasCover?.(node)) return true;
      const box = node.getBoundingClientRect();
      if (box.width && box.height) {
        for (const [surface, rect] of this.surfaces) {
          if (
            box.left < rect.right &&
            rect.left < box.right &&
            box.top < rect.bottom &&
            rect.top < box.bottom &&
            !surface.contains(target)
          ) {
            return true;
          }
        }
      }
      for (
        let tree: ParentNode | null = node;
        tree;
        tree = tree === node ? node.shadowRoot : null
      ) {
        for (let child = tree.firstElementChild; child; child = child.nextElementSibling) {
          if (reaches(child)) return true;
        }
      }
      return false;
    };
    const result = reaches(target);
    this.overlaps.set(target, result);
    return result;
  }
}

export interface MotionTrackingContext {
  glassSelector: string;
  occluderSelector: string;
  getStyle: (element: Element) => CSSStyleDeclaration | undefined;
  isInTopLayer: (element: Element) => boolean;
  /** Test ordinary motion against this tick's Glass boxes; keep observing transforms while disjoint. */
  observeVisualMotion: (target: Element, transforms: boolean) => boolean;
}

export const animationIsActive = (animation: Animation): boolean =>
  animation.playState === 'running' || animation.pending;

export function isScrollFade(target: Element | null, property: string): boolean {
  return (
    (property === '--ui-scroll-edge-block-start' || property === '--ui-scroll-edge-block-end') &&
    target?.classList.contains('ui-scroll-top__viewport') === true
  );
}

const isStaticPropertyName = (property: string): boolean =>
  property === '--neoverse-button-tone-color' ||
  (property.length > 0 && !property.startsWith('--') && staticTransitionProperty.test(property));

/** Color-only and paint-only transitions cannot move a surface, change its clip,
 *  or alter occlusion. Track custom properties unless they only paint feedback. */
export function isStaticTransition(event: Event): boolean {
  const property = (event as TransitionEvent).propertyName;
  return typeof property === 'string' && isStaticPropertyName(property);
}

const isTransformProperty = (property: string | undefined): boolean =>
  property === 'transform' ||
  property === 'translate' ||
  property === 'rotate' ||
  property === 'scale';

const movesFloatingOccluder = (
  target: Element,
  getStyle?: (element: Element) => CSSStyleDeclaration | undefined,
): boolean => {
  const style = getStyle?.(target) ?? target.ownerDocument.defaultView?.getComputedStyle(target);
  const position = style?.position;
  return (
    position === 'fixed' ||
    position === 'sticky' ||
    target.hasAttribute('data-neoverse-glass-occluder')
  );
};

export function isInHiddenTree(
  element: Element,
  getStyle?: (target: Element) => CSSStyleDeclaration | undefined,
): boolean {
  if (element.getClientRects().length > 0) return false;
  const view = element.ownerDocument.defaultView;
  for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
    const style = getStyle ? getStyle(ancestor) : view?.getComputedStyle(ancestor);
    if (style?.display === 'none') return true;
  }
  return false;
}

export function isVisualOnlyMotionEvent(event: Event): boolean {
  if (event.type === 'transitionrun' || event.type === 'transitionstart') {
    const property = (event as TransitionEvent).propertyName;
    return (
      typeof property === 'string' && property.length > 0 && visualOnlyProperties.has(property)
    );
  }
  return (
    event.type === 'pointerdown' ||
    event.type === 'pointerup' ||
    event.type === 'pointercancel' ||
    event.type === 'keydown' ||
    event.type === 'keyup' ||
    event.type === 'focusin' ||
    event.type === 'focusout'
  );
}

export function shouldTrackMotionEvent(
  event: Event,
  target: Element,
  glassSelector: string,
  occluderSelector: string,
): boolean {
  if (isStaticTransition(event) || target.closest(motionStaticSelector)) {
    return false;
  }
  if (event.type === motionWakeEventName) {
    return true;
  }
  const nearSurface = Boolean(
    target.closest(glassSelector) ||
      target.closest(occluderSelector) ||
      target.querySelector(glassSelector) ||
      target.querySelector(occluderSelector),
  );
  if (
    event.type === 'transitionrun' ||
    event.type === 'transitionstart' ||
    event.type === 'transitionend' ||
    event.type === 'transitioncancel' ||
    event.type === 'animationstart' ||
    event.type === 'animationend' ||
    event.type === 'animationcancel'
  ) {
    if (nearSurface) return true;
    if (event.type.startsWith('animation')) return true;
    const property = (event as TransitionEvent).propertyName;
    if (isTransformProperty(property) || property === 'opacity' || property === 'visibility') {
      return true;
    }
    if (event.type.startsWith('transition')) {
      // Layout-affecting transitions on non-glass siblings can shift adjacent Glass.
      if (
        typeof property === 'string' &&
        property.length > 0 &&
        !visualOnlyProperties.has(property)
      ) {
        return true;
      }
    }
    return false;
  }
  return nearSurface;
}

export function needsEdgeFrame(animation: Animation, context: MotionTrackingContext): boolean {
  if (!animationIsActive(animation)) return false;
  if (
    'transitionProperty' in animation &&
    typeof animation.transitionProperty === 'string' &&
    isStaticPropertyName(animation.transitionProperty)
  ) {
    return false;
  }

  const effect = animation.effect;
  if (!effect || !('getKeyframes' in effect)) return true;

  const keyframeEffect = effect as KeyframeEffect;
  if (keyframeEffect.pseudoElement?.startsWith('::view-transition')) return false;

  const target = keyframeEffect.target;
  if (target) {
    if (
      'transitionProperty' in animation &&
      typeof animation.transitionProperty === 'string' &&
      isScrollFade(target, animation.transitionProperty)
    )
      return false;
    if (!target.isConnected || isInHiddenTree(target, context.getStyle)) return false;
    if (target.closest(motionStaticSelector)) return false;
  }

  let hasProperties = false;
  let staticOnly = true;
  let visualOnly = true;
  let transforms = false;
  for (const frame of keyframeEffect.getKeyframes()) {
    for (const key in frame) {
      if (key === 'offset' || key === 'computedOffset' || key === 'easing' || key === 'composite') {
        continue;
      }
      hasProperties = true;
      if (!staticKeyframeProperties.has(key)) staticOnly = false;
      if (!visualOnlyProperties.has(key)) visualOnly = false;
      if (isTransformProperty(key)) transforms = true;
    }
  }

  if (hasProperties && staticOnly) return false;
  if (hasProperties && visualOnly) {
    if (!target) return true;
    if (transforms && movesFloatingOccluder(target, context.getStyle)) return true;
    // Native top-layer elements own local CSS edges above the document canvas.
    if (context.isInTopLayer(target)) return false;
    if (
      target.matches(context.glassSelector) ||
      target.matches(context.occluderSelector) ||
      target.querySelector(context.glassSelector) ||
      target.querySelector(context.occluderSelector)
    ) {
      return true;
    }
    if (keyframeEffect.getComputedTiming?.().iterations === Number.POSITIVE_INFINITY) return false;
    return context.observeVisualMotion(target, transforms);
  }

  // Layout-affecting animations (including WAAPI width/height and details::details-content).
  const timing =
    typeof keyframeEffect.getComputedTiming === 'function'
      ? keyframeEffect.getComputedTiming()
      : undefined;
  if (
    timing?.iterations === Number.POSITIVE_INFINITY &&
    target &&
    !target.matches(context.glassSelector) &&
    !target.querySelector(context.glassSelector)
  ) {
    return false;
  }
  return true;
}

export function hasAnyDocumentEdgeMotion(
  ownerDocument: Document,
  context: MotionTrackingContext,
): boolean {
  const animations = ownerDocument.getAnimations?.();
  if (!animations || animations.length === 0) return false;
  for (const animation of animations) {
    if (needsEdgeFrame(animation, context)) return true;
  }
  return false;
}

export function hasActiveEdgeMotion(
  ownerDocument: Document,
  animatedElements: Set<Element>,
  context: MotionTrackingContext,
): boolean {
  let moving = false;
  for (const element of animatedElements) {
    const animations = element.getAnimations?.() ?? [];
    if (!element.isConnected || !animations.some(animationIsActive)) {
      animatedElements.delete(element);
    } else if (!moving && animations.some((animation) => needsEdgeFrame(animation, context))) {
      moving = true;
    }
  }
  if (moving) return true;
  return hasAnyDocumentEdgeMotion(ownerDocument, context);
}
