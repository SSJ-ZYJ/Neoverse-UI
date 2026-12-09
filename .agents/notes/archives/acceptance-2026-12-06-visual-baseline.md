# 2026-12-06 Neoverse-UI 0.6.0 development visual baseline

Status: adopted

This records the Design Lab for manual visual comparison at dev revision
**9620b61** with the frame backdrop sizing correction. The [published 0.5.0 reference](acceptance-2026-12-04-visual-baseline.md)
remains unchanged.

| Scene | Reference |
| --- | --- |
| Core surfaces in Glass, Frosted, and Solid | [Light](../../../docs/images/visual-baseline-0.6.0/light-three-materials.png), [Dark](../../../docs/images/visual-baseline-0.6.0/dark-three-materials.png) |
| Dock and InputGroup in dark Glass | [Dock](../../../docs/images/visual-baseline-0.6.0/dark-glass-dock.png), [InputGroup](../../../docs/images/visual-baseline-0.6.0/dark-glass-input-group.png) |
| SearchBox with a selection and an option hovered | [Glass](../../../docs/images/visual-baseline-0.6.0/dark-glass-search-filter.png), [Frosted](../../../docs/images/visual-baseline-0.6.0/dark-frosted-search-filter.png), [Solid](../../../docs/images/visual-baseline-0.6.0/dark-solid-search-filter.png) |
| Image preview with its Glass toolbar | [Light](../../../docs/images/visual-baseline-0.6.0/light-glass-image-preview.png), [Dark](../../../docs/images/visual-baseline-0.6.0/dark-glass-image-preview.png) |
| Layout examples | [Desktop AppShell](../../../docs/images/visual-baseline-0.6.0/light-glass-app-shell.png), [Mobile JSON layout](../../../docs/images/visual-baseline-0.6.0/dark-glass-layout-schema-mobile.png) |

The [capture manifest](../../../docs/images/visual-baseline-0.6.0/manifest.json)
records the routes, Chromium version, viewport, and page renderer. The SearchBox
uses the query **atlas** with the team filter open.

These stills are manual references, not Playwright golden snapshots or release
approval. Interaction and optical results are tracked separately in the
[test registry](../../../docs/testing/README.md).
