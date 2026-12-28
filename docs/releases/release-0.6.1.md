# Neoverse UI 0.6.1 release record

Status: adopted

Published on 2026-12-22. This patch updates seven packages from the
[0.6.0 release](release-0.6.0.md). Use the [0.6.0 migration guide](migration-0.6.0.md)
for the layout and motion APIs introduced on this line.

## Coordinated versions

| Packages | Previous | Published |
| --- | --- | --- |
| Tokens, Tailwind, Overlay Runtime | 0.5.0 | 0.5.1 |
| Motion | 0.4.0 | 0.4.1 |
| Glass Runtime | 0.3.1 | 0.3.2 |
| Vue, React | 0.6.0 | 0.6.1 |
| Giscus Theme | 0.2.1 | 0.2.1 (unchanged) |

## What changed

- `UiDock` accepts `shape="pill"` and keeps `rounded` as the default. Dock,
  Sidebar, Tabs and SegmentedControl distinguish pointer drags from clicks and
  keep adjacent touch targets separate. Route state stays with the consumer.
- Dialogs and anchored panels finish their exits in browsers that cannot retain
  a closing panel in the top layer. Image Preview preserves the image proportions
  and falls back to a fade when the thumbnail is fully hidden.
- For scrolling regions, `data-neoverse-glass-edge-pass="css"` keeps nested
  Aurora Glass edges on CSS without disabling the renderer elsewhere. Use the
  matching Tailwind and Glass Runtime versions above.
- React controlled inputs and textareas retain the final text after IME
  composition in Firefox.

## Publication evidence

[PR #18](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/18) prepared the patch and
[PR #19](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/19) versioned the packages.
The [first release run](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/51035430144)
stopped before packing. [PR #20](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/20)
corrected Firefox input handling without another version bump.
The [release run on `7bb5ccf`](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/51047108707)
published the packages and verified installation from the official npm registry
without local overrides.
