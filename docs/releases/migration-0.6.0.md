# Migrating to 0.6.0 (Layout, Motion and Expansion)

Status: adopted

[Chinese](../zh-CN/releases/migration-0.6.0.md)

The 0.6.0 release line adds the CSS-first layout system, declarative motion and
three components. It has no breaking public API changes: existing imports,
props, tokens and CSS variable names keep their meaning. Upgrade the directly
consumed `@neoverse-ui/*` packages together because the adapters depend on the
shared Tokens, Tailwind, Motion and Overlay Runtime changes. Packages have
independent versions: use the coordinated table in the
[0.6.0 release record](release-0.6.0.md), not `0.6.0` for every dependency.

## Coordinated versions

| Packages | Published |
| --- | --- |
| Tokens, Tailwind, Overlay Runtime | 0.5.0 |
| Motion | 0.4.0 |
| Glass Runtime | 0.3.1 |
| Vue, React | 0.6.0 |
| Giscus Theme | 0.2.1 (unchanged) |

## Additions to adopt

- **Layout primitives.** `UiGrid`, `UiGridItem`, `UiStack`, `UiContainer`,
  `UiSplitPane` and `UiAppShell` are material-free layout wrappers in Vue and
  React. `UiGrid` and `UiStack` accept responsive `base`/`sm`/`md`/`lg`/`xl`/`2xl`
  values and can opt into named `nv-layout` container queries through
  `queryScope` on `UiContainer` and `responsiveTo="container"` on descendants.
- **Declarative motion.** `UiReveal`, `UiStagger` and `UiCollapse` wrap the
  SSR-safe `attachScrollReveal`, `applyMotionStagger` and `animateDisclosure`
  primitives. `attachScopedLayoutReflow` (and the Vue/React
  `useScopedLayoutReflow`) animates only opted-in retained layout items;
  `useSharedElementTransition` with `sharedElementAttrs` and
  `useLayoutWidthMotion` are available in both adapters.
- **Tree, carousel and file upload.** `UiTree` implements the WAI-ARIA TreeView
  keyboard contract, `UiCarousel` uses CSS scroll snap with loop navigation, and
  `UiFileUpload` covers native selection, drag-and-drop and client-side
  validation while leaving upload transport to the consumer.
- **Shared indicator and drag runtime.** `@neoverse-ui/motion` exports
  `attachControlSurfaceIndicator` for Dock/ControlSurface navigation markers and
  selection plates. `SelectionIndicatorOptions` and `SelectionPlateOptions`
  accept `draggable`; Dock, Sidebar, Tabs and SegmentedControl follow pointer
  drags and settle once on the nearest enabled destination.

## Behavior changes without API removal

- `UiStatCard` and other automatic surfaces already default to `surface="auto"`;
  explicit `surface="glass-elevated"` remains valid.
- `UiSegmentedControl` has no `loading` state; use `disabled` and the
  consumer's own busy indication.
- Dark Aurora Glass form fields use a neutral gray tint; dark Tabs, Pagination
  and SegmentedControl selection tints follow the shared Dark Glass palette.
- Appearance cutouts, overlay reveals, disclosure motion and image preview
  flights preserve geometry and proportions across themes, zoomed ancestors and
  engines without top-layer exit transitions.

## Verification order

1. Update all directly consumed `@neoverse-ui/*` packages together and refresh
   the lockfile or local sync output.
2. Run the consumer's typecheck and production build on Windows and Linux.
3. Verify SSR HTML and client hydration for the new layout primitives and
   motion wrappers, including reduced motion and no-JavaScript fallbacks.
4. Check navigation, forms, overlays, terminals and new components in Light and
   Dark themes, plus Reduced Motion, Reduced Transparency and Forced Colors.
5. Confirm Glass edges stay attached to scrolling content when a container opts
   into `data-neoverse-glass-edge-pass="css"` with matching Tailwind and Glass
   Runtime versions.
