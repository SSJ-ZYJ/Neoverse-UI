/**
 * @neoverse-ui/motion — the single motion contract for Neoverse UI.
 *
 * Everything animated in the library resolves to the tokens and the presence
 * engine shipped here (`@neoverse-ui/motion/css`). Components never hardcode
 * durations, easings, or keyframes for presence: they declare *which* role or
 * preset they need, and this package decides how it moves.
 */

export { cssTimeToMilliseconds } from './foundation/css-time.js';
export type {
  MotionDistance,
  MotionDuration,
  MotionEasing,
  MotionRole,
} from './foundation/motion-tokens.js';
export {
  motionDistances,
  motionDurations,
  motionEasings,
  motionRoles,
} from './foundation/motion-tokens.js';
export { prefersReducedMotion } from './foundation/reduced-motion.js';
export { syncCaretFlight } from './layout/caret-flight.js';
export type { ControlSurfaceIndicatorOptions } from './layout/control-surface-indicator.js';
export { attachControlSurfaceIndicator } from './layout/control-surface-indicator.js';
export type { DockWidthMotion } from './layout/dock-width-motion.js';
export { createDockWidthMotion } from './layout/dock-width-motion.js';
export type { EdgeSpringScrollOptions } from './layout/edge-spring-scroll.js';
export { attachEdgeSpringScroll } from './layout/edge-spring-scroll.js';
export type { InputCaret } from './layout/input-caret.js';
export { syncInputCaret } from './layout/input-caret.js';
export type {
  LayoutHandoffHandle,
  LayoutHandoffOptions,
  LayoutHandoffRect,
} from './layout/layout-handoff.js';
export {
  attachLayoutHandoff,
  cancelLayoutHandoff,
  captureLayoutHandoff,
  layoutHandoffAttribute,
  layoutHandoffResizeAttribute,
  reconcileLayoutHandoff,
} from './layout/layout-handoff.js';
export { attachLayoutReflow } from './layout/layout-reflow.js';
export type { LayoutSizeMotionOptions } from './layout/layout-size.js';
export { attachLayoutSizeMotion } from './layout/layout-size.js';
export type {
  LayoutWidthAnimation,
  LayoutWidthOptions,
  LayoutWidthSample,
} from './layout/layout-width.js';
export { animateLayoutWidths, captureLayoutWidths } from './layout/layout-width.js';
export type { MotionTrackAnimation, MotionTrackOptions } from './layout/motion-track.js';
export {
  animateMotionTrack,
  resolveMotionDistance,
  resolveMotionDuration,
  resolveMotionEasing,
  sampleCubicBezier,
} from './layout/motion-track.js';
export type {
  ScopedLayoutReflow,
  ScopedLayoutReflowOptions,
} from './layout/scoped-layout-reflow.js';
export {
  attachScopedLayoutReflow,
  scopedLayoutItemAttribute,
  scopedLayoutStaticAttribute,
} from './layout/scoped-layout-reflow.js';
export { attachSegmentedControlSlider } from './layout/segmented-control-slider.js';
export type { SelectionIndicatorOptions } from './layout/selection-indicator.js';
export { attachSelectionIndicator } from './layout/selection-indicator.js';
export type { SelectionPlateOptions } from './layout/selection-plate.js';
export { attachSelectionPlate } from './layout/selection-plate.js';
export { selectionReboundEasing } from './layout/selection-rebound.js';
export type {
  ParticleDissolveDebugState,
  ParticleDissolveHandle,
  ParticleDissolveMode,
  ParticleDissolveOptions,
  ParticleDissolvePreset,
  ParticleDissolvePresetName,
} from './particles/particle-dissolve.js';
export {
  createParticleDissolve,
  particleDissolvePresets,
  prewarmParticleDissolve,
  supportsParticleCapture,
  supportsParticleDissolve,
} from './particles/particle-dissolve.js';
export type { DisclosureAnimation, DisclosureMotionOptions } from './presence/disclosure.js';
export { animateDisclosure } from './presence/disclosure.js';
export type {
  PresenceExitOptions,
  PresenceFallback,
  PresenceOrigin,
  PresenceVariant,
} from './presence/presence.js';
export {
  observePresenceExit,
  presenceAppearClassName,
  presenceClassNames,
  presenceContentAttribute,
  presenceDataAttribute,
  presenceFallbackAttribute,
  presenceFallbacks,
  presenceLayerClassName,
  presenceOriginAttribute,
  presenceReplayAttribute,
  presenceStagger,
  presenceTransitionName,
  presenceVanishClassName,
  presenceVariants,
  replayPresence,
} from './presence/presence.js';
export type {
  ScrollRevealHandle,
  ScrollRevealOptions,
  ScrollRevealState,
} from './presence/scroll-reveal.js';
export {
  attachScrollReveal,
  motionStaticAttribute,
  resolveScrollRoot,
  scrollRevealAttribute,
  scrollRevealDistanceAttribute,
  scrollRevealFadeAttribute,
  scrollRootAttribute,
} from './presence/scroll-reveal.js';
export type {
  MotionStaggerHandle,
  MotionStaggerOptions,
  MotionStaggerTrigger,
} from './presence/stagger.js';
export { applyMotionStagger } from './presence/stagger.js';
export type {
  AppearanceTransitionKind,
  AppearanceTransitionOptions,
} from './transitions/appearance-transition.js';
export {
  animateAppearanceChange,
  stopAppearanceTransition,
} from './transitions/appearance-transition.js';
export type { DepthTransitionOptions } from './transitions/depth-transition.js';
export { captureDepthTransition, stopDepthTransition } from './transitions/depth-transition.js';
export { localeGroupAttribute } from './transitions/locale-layout.js';
export type {
  PageTransitionBackgroundMode,
  PageTransitionDirection,
  PageTransitionOrigin,
  PageTransitionScope,
  PageTransitionVariant,
  ParticlePipelinePreference,
  ViewTransitionOptions,
} from './transitions/page-transition.js';
export {
  dissolveSourceAttribute,
  incomingAttribute,
  isWholePageTransitionVariant,
  pageTransitionAttribute,
  pageTransitionBackgroundAttribute,
  pageTransitionContentAttribute,
  pageTransitionDirectionAttribute,
  pageTransitionDirections,
  pageTransitionMorphAttribute,
  pageTransitionScopeAttribute,
  pageTransitionSnapshotName,
  pageTransitionTargetAttribute,
  pageTransitionVariants,
  particleCanvasClassName,
  particleTransitionAttribute,
  startViewTransition,
  stopViewTransition,
  supportsViewTransition,
  toMorphSnapshotName,
  viewTransitionAttribute,
  wholePageTransitionVariants,
} from './transitions/page-transition.js';
