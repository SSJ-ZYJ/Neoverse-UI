export const motionWakeEventName = 'neoverse-motion-start';

// Decorative indicators confined inside their own surface never move an edge
// or occlude another surface.
export const motionStaticSelector = [
  '.ui-control-surface__indicator',
  '.ui-navigation-item__indicator',
  '.ui-tabs__indicator',
  '.ui-pagination__indicator',
  // ScrollTimeline stays running between scroll events, even on an idle page.
  '.ui-scrollbar__thumb',
  '.ui-segmented-control__slider',
  '.ui-slider__fill',
  '.ui-slider__input',
  '.ui-slider__readout',
].join(', ');

const staticTransitionProperty =
  /^(?:color|box-shadow|text-shadow|fill|stroke|stroke-dashoffset|stroke-dasharray|caret-color|accent-color|text-decoration-color|background-position(?:-[xy])?|.+?-color)$/i;

export const visualOnlyProperties = new Set([
  'transform',
  'translate',
  'rotate',
  'scale',
  'opacity',
  'filter',
  'clipPath',
  'clip-path',
  'visibility',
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

export interface MotionTrackingContext {
  glassSelector: string;
  occluderSelector: string;
  getStyle: (element: Element) => CSSStyleDeclaration | undefined;
  isInTopLayer: (element: Element) => boolean;
}

export const animationIsActive = (animation: Animation): boolean =>
  animation.playState === 'running' || animation.pending;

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
    if (!target.isConnected || isInHiddenTree(target, context.getStyle)) return false;
    if (target.closest(motionStaticSelector)) return false;
  }

  const properties: string[] = [];
  for (const frame of keyframeEffect.getKeyframes()) {
    for (const key of Object.keys(frame)) {
      if (key !== 'offset' && key !== 'computedOffset' && key !== 'easing' && key !== 'composite') {
        properties.push(key);
      }
    }
  }

  if (
    properties.length > 0 &&
    properties.every((property) => staticKeyframeProperties.has(property))
  ) {
    return false;
  }

  if (properties.length > 0 && properties.every((property) => visualOnlyProperties.has(property))) {
    if (!target) return true;
    // Fixed/sticky chrome and explicit occluders sliding over Glass change its
    // visible rim even though neither surface rect nor DOM attributes mutate.
    if (
      properties.some((property) => isTransformProperty(property)) &&
      movesFloatingOccluder(target, context.getStyle)
    ) {
      return true;
    }
    const affectsSurface =
      target.matches(context.glassSelector) ||
      target.matches(context.occluderSelector) ||
      target.querySelector(context.glassSelector) !== null ||
      target.querySelector(context.occluderSelector) !== null;
    if (!affectsSurface) {
      // An ordinary sibling can move over a rim. Keep internal and decorative
      // motion passive, but follow finite motion outside the surface tree.
      if (target.closest(context.glassSelector) || context.isInTopLayer(target)) return false;
      return keyframeEffect.getComputedTiming?.().iterations !== Number.POSITIVE_INFINITY;
    }
    // Native top-layer elements (:modal, :popover-open, leaving overlay: auto)
    // paint above the document WebGL canvas and own local CSS edges. Settled
    // occlusion refreshes on open, close, and transitionend without spinning
    // uncapped per-frame repaints during visual-only transitions.
    if (context.isInTopLayer(target)) return false;
    return true;
  }

  // Pure transforms on non-surface, non-occluding descendants never move a
  // surface's border box or change candidate occlusion rects (candidates are
  // glass surfaces, explicit occluders, and tracked top layers). Excluding them
  // avoids per-frame full-canvas edge redraws for inline content motion such as
  // track pucks or inner icon lifts inside glass cards.
  if (
    properties.length > 0 &&
    properties.every((property) => isTransformProperty(property)) &&
    target &&
    !target.matches(context.glassSelector) &&
    target.querySelector(context.glassSelector) === null &&
    !movesFloatingOccluder(target, context.getStyle) &&
    !context.isInTopLayer(target)
  ) {
    return false;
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
