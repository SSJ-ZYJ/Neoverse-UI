---
"@neoverse-ui/tokens": minor
"@neoverse-ui/tailwind": minor
"@neoverse-ui/motion": minor
"@neoverse-ui/vue": minor
"@neoverse-ui/react": minor
---

Complete the CSS-first layout system and declarative motion layer for 0.6.0:

- Extend `UiGrid`, `UiStack`, and `UiAppShell` with responsive alignment, distribution, wrapping, split gaps, auto-flow, container-query shell responsiveness, and opt-in sticky headers.
- Add `UiGridItem`, resizable keyboard-accessible `UiSplitPane`, and CSS-first aspect-ratio, sticky, and viewport/container responsive visibility utilities.
- Add SSR-safe `attachScrollReveal` and `applyMotionStagger` primitives in `@neoverse-ui/motion` along with Vue and React `UiReveal`, `UiStagger`, `UiCollapse`, `useScopedLayoutReflow`, `useSharedElementTransition`, and React `useLayoutWidthMotion`.
