# 2026-12-04 Neoverse-UI 0.5.0 visual baseline

Status: historical

This records the 0.5.0 candidate's current design after the shared Glass edge and
dark field separation corrections. It supersedes the six material references
in the [M9 acceptance record](acceptance-2026-11-27-m9.md) for the scenes below.
Dark Glass field references were refreshed after correcting the black-level
regression; the input blur and shared rim are unchanged.

| Scene | Reference |
| --- | --- |
| Core Cards, controls, and navigation in Glass, Solid, and Frosted | [Light](../../../docs/images/visual-baseline-0.5.0/light-three-materials.png), [Dark](../../../docs/images/visual-baseline-0.5.0/dark-three-materials.png) |
| Dark Glass Dock | [Standard and compact](../../../docs/images/visual-baseline-0.5.0/dark-glass-dock.png) |
| Dark Glass InputGroup | [Shared field surface](../../../docs/images/visual-baseline-0.5.0/dark-glass-input-group.png) |
| Dark SearchBox filter selection and hover | [Glass](../../../docs/images/visual-baseline-0.5.0/dark-glass-search-filter.png), [Frosted](../../../docs/images/visual-baseline-0.5.0/dark-frosted-search-filter.png), [Solid](../../../docs/images/visual-baseline-0.5.0/dark-solid-search-filter.png) |

The [capture manifest](../../../docs/images/visual-baseline-0.5.0/manifest.json)
records the Design Lab routes, Chromium version, viewport, and renderer.
SearchBox references use the query `atlas`, then open the team filter and
hover an unselected option while leaving the current option selected. The
renderer is active for Glass and inactive in the Frosted and Solid filter scenes.

These are manual references, not Playwright golden snapshots or evidence of
spatial refraction. Keep the behavioral, accessibility and optical checks in the
[test registry](../../../docs/testing/README.md) independent.
