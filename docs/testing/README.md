# Testing

Status: adopted

This file is the registry for repository test scope, the browser spec ownership, and the commands that run them. Package implementations own their unit tests; this document owns only how test files are registered and verified.

## Scope registry

The table is the single declaration of test scope. A test file must fall inside a registered scope, and a registered scope must match at least one file. `Level` is `unit` for pure logic, `module` for cross-module work or temporary directories, and `system` for browser behavior on a production build. `Runner` is `bun-test` or `playwright`. `Metadata` requires per-file mechanical evidence: `browser` requires the playwright runner, `isolated` requires a `mkdtemp` call, `scene` requires an `@cinematic` tag, and `snapshot` requires `toHaveScreenshot` plus a PNG baseline. Every file in a scope must carry declared evidence, and no file may carry undeclared evidence; malformed or duplicate rows also fail `check:test-registry`.

Registration does not execute a test. Every `bun-test` or `vitest` file must additionally be covered by a `bun test` or `vitest` command reachable from the root `test` script. The checker follows `bun run` calls, expands `--filter` workspace patterns, and stops at cycles; an orphan script that the root entry never calls does not cover a test. Commands resolve against their own package directory, and both runners apply the same rule: with no file target a command covers that package's tests, with an explicit file or directory target it covers only those files. Playwright specs are covered by their config instead.

| Scope | Level | Runner | Args | Metadata |
| --- | --- | --- | --- | --- |
| `packages/*/src/*.test.ts` | unit | bun-test | — | — |
| `packages/*/src/tests/*.test.ts` | unit | bun-test | — | — |
| `packages/*/src/tests/*/*.test.ts` | unit | bun-test | — | — |
| `packages/*/src/tests/*/*.test.tsx` | unit | bun-test | — | — |
| `apps/playground/src/tests/*.test.ts` | unit | bun-test | — | — |
| `apps/playground/dev/*.test.ts` | module | bun-test | — | isolated |
| `scripts/dev/*.test.ts` | unit | bun-test | — | — |
| `scripts/dev/integration/*.test.ts` | module | bun-test | — | isolated |
| `scripts/gates/*.test.ts` | unit | bun-test | — | — |
| `scripts/release/*.test.ts` | module | bun-test | — | isolated |
| `scripts/requests/*.test.ts` | module | bun-test | — | isolated |
| `scripts/sync/*.test.ts` | module | bun-test | — | isolated |
| `tests/e2e/*/*.spec.ts` | system | playwright | — | browser |
| `tests/optics/*.spec.ts` | system | playwright | — | browser |

Cross-browser coverage is declared in `playwright.cross-browser.config.ts` and checked against the `tests/e2e` rows. The `scripts/gates/` checks are static repository checks, not tests; their inventory lives in [scripts/AGENTS.md](../../scripts/AGENTS.md).

A test asserts an observable user outcome: a panel opens, focus returns, a value is submitted, a link navigates, a control keeps its token size. Geometry, color contrast and material-tier wiring stay as computed-style assertions because they are deterministic across engines and describe a contract. Pixel probes, screenshot baselines and animation-frame accounting were removed: genuine optical quality (directional light, chroma retention, refraction) is verified by manual acceptance against [Material standards](../architecture/material-standards.md), not by the e2e gate. Tests use both Chromium projects (1920×1080 desktop and 390px touch) by default. Use `@desktop-baseline` only for a viewport- and input-independent contract, such as form serialization, semantic markup, theme resolution, or a renderer lifecycle check. The tag filters out its redundant touch-project execution; it does not affect Firefox, WebKit, or SwiftShader. Layout, touch, and viewport-sensitive overlay and Glass geometry retain their relevant projects. Set `NEOVERSE_UI_E2E_ALL_VIEWPORTS=1` to include the tagged cases in the touch project for diagnosis. A test that applies to only one layout skips itself with a stated reason.

Use the narrowest layer that can detect the regression. Browser specs cover
rendered layout, real interaction, and adapter integration, not fixture wiring
or a second copy of a unit assertion. Repeat a scenario across themes only when
its expected appearance or behavior depends on the theme. For layout, sample
the widths and languages that exercise distinct responsive behavior instead of
running every theme, width, and language combination.
Combine related assertions on the same fixture when they can share one
navigation without changing the initial state required by the regression.
Keep distinct engine, input, or rendering paths explicit.

## Browser specs

`tests/e2e/` is organised by responsibility domain (`materials/`, `components/`, `overlays/`, `motion/`, `playground/`, `accessibility/`, `parity/`), split into focused specs when an area outgrows the test-file budget, with the shared adapter and fixture helpers in `tests/support/e2e.ts`.

| Spec | Covers |
| --- | --- |
| `components/forms.spec.ts` | Field wiring, text submission, change-only autofill and IME, Select keyboard and controlled rejection, readonly choice submission and consumer reset, number steps and caret positioning, SearchBox pointer and keyboard activation, outside and Tab dismissal, nested Escape order, full-field anchored entry and exit, reduced motion, query clearing, filter independence and native submission, accessibility roles |
| `components/form-feedback.spec.ts` | Pointer and Tab focus, caret movement on edits and navigation, code cell focus, circular Switch travel, separate MultiSelect choices, SearchBox filters with a locked query, InputGroup material continuity, calendar selection during hover and press, anchored form popup motion and stacking |
| `components/date-field.spec.ts` | Field label activation, separate date trigger and calendar IDs, description and error associations, disabled and read-only fields |
| `components/form-contrast.spec.ts` | Dark Glass code cell transmission, SearchBox placeholder legibility, contrast of search selection and keyboard targets, and surface parity between standalone and grouped inputs across themes and materials |
| `overlays/dialog.spec.ts` | Dialog lifecycle, title actions, Escape during and after input composition, focus return, portal paint, and per-dialog backdrop and panel timing |
| `overlays/overlays.spec.ts` | Popover and dropdown lifecycle, dismissal, focus return, Glass edge masking and restoration, anchor tracking, native and fallback tooltip contours, unified overlay typography and destructive confirmation |
| `overlays/toast.spec.ts` | Toast geometry and contrast, Glass body and dismiss rims without WebGL, reduced transparency, keyboard and touch activation, timer replacement, pause and dismissal |
| `overlays/image-preview.spec.ts` | Image readiness and replacement, modal occlusion, entrance, exit and zoom motion, background scroll locking through thumbnail return, toolbar press feedback, direct panning, focus return, Tab after Escape, and reduced motion in both adapters |
| `overlays/command.spec.ts` | Command search, selection, entrance and exit motion, press feedback, dismissal, focus return, Tab and Shift+Tab after Escape, and reduced motion in both adapters |
| `overlays/context-menu.spec.ts` | Cursor menu and submenu lifecycle, keyboard entry, hover wash, stationary rims during scroll, positioning corrections, viewport clamping, touch and no-Popover fallback, native menu passthrough and peer handoff |
| `overlays/overlay-layering.spec.ts` | Tooltip focus, clipping and arrow tracking, dialog and panel reveals, constant content dimensions during motion, focus return, drawer and toolbar hit testing, anchored fallback overlap, staggered menu exits, reduced motion, gaps and iframe isolation |
| `components/navigation.spec.ts` | Breadcrumb links and hover feedback, contents selection during native anchor scrolling, dock links and trailing content, step flow, navigation-item feedback and marker geometry, dark Glass selection contrast, Explorer hover and route selection |
| `components/scroll-containment.spec.ts` | Unexpected scrollbar and sideways-scroll containment for segmented controls, tabs, breadcrumbs, pagination, sidebars, command results and vertical menus; collapsed sidebar link widths, hit targets and selection alignment |
| `components/dock-indicator.spec.ts` | Frame backdrop sizing, synchronized selection motion and settling, reduced motion, compact geometry, stacked labels at text zoom, dynamic destinations, matched rounded and capsule contours, keyboard navigation, magnified preview and the dark Glass boundary |
| `components/navigation-drag.spec.ts` | Press feedback with and without bottom or leading markers, mouse and touch dragging in Dock and grouped Sidebar, compact Dock edge pulls and rapid reversals under zoom, distance-dependent Dock stretch, bounded selection rebound, interrupted thumb travel, native destination activation, off-axis cancellation, local reveal of the active item and normal scrolling from inactive Sidebar rows |
| `components/zoom-geometry.spec.ts` | Native and legacy Chromium navigation alignment, nested CSS zoom, transforms and viewport hit testing |
| `components/segmented-control.spec.ts` | Direction keys and roving tab stop, rejected and disabled choices, uniform stationary press, moving thumb stretch, held-drag preview, selected button, responsive icons and labels, Aurora Glass well, pill and rounded shapes |
| `components/surfaces.spec.ts` | Grouped-control scale motion, tabs, pagination, disclosure, table, skeleton, timeline, stat card, scrollbar dragging and asynchronous keyboard scrolling |
| `components/avatar.spec.ts` | Avatar initials and placeholder icon, fallback alignment and image loading, success and failure in both adapters |
| `components/table-navigation.spec.ts` | Stacked table rows, localized column labels, optional actions, cursor paging and known totals |
| `components/time-picker.spec.ts` | Time entry, invalid values, wheel alignment, bidirectional wrapping, rapid scrolling, smooth and reduced motion, pointer-based column selection, keyboard navigation, cancellation, confirmation and focus return in both adapters |
| `components/tabs.spec.ts` | Tabs horizontal drag and cancellation, external panel naming, narrow layouts, touch targets and keyboard access to overflow |
| `components/scroll-area.spec.ts` | Document rail first paint, navigation, content growth, drag cancellation and recovery across nested dialogs, keyboard fallback, fixed header and frame geometry, corners, materials and fades in LTR and RTL |
| `components/tag.spec.ts` | Semantic tag contrast, selection motion, in-place closing and sibling reflow, gallery filtering and preview dismissal |
| `components/expansion-components.spec.ts` | Tree branch motion, keyboard focus and pointer selection, Carousel controls, indicators, keyboard, loop and mid-scroll resize alignment, FileUpload removal, batch rejection and translated feedback, Spinner block layout, React fixture parity, and Phase C composition scenes |
| `components/terminal.spec.ts` | Transcript composition, busy prompt alignment, caret stretch and reversal during edits and navigation, reduced motion, masked caret and suggestion privacy, IME guard, tail following, reader intent |
| `motion/motion.spec.ts` | Horizontal drag, inertia and edge return, list reorder, entrance replay, page transitions, page dissolve, disclosure expansion and collapse, React presence exit, reduced motion, layout width on a language switch, viewport origins after dismissal and scroll, theme reveal reversal and thumb color continuity |
| `motion/segmented-appearance.spec.ts` | Theme origins and reversals, live language selection during asynchronous updates and isolation of named snapshots |
| `motion/declarative-motion.spec.ts` | Inert exits and foreground reveals, declarative scroll reveal, stagger waves, native disclosure interpolation, mounted collapse guards, and shared-element transitions in Vue and React |
| `motion/multiselect-tags.spec.ts` | MultiSelect tag entry, in-place exit, keyboard removal, filtering and selection feedback in both adapters |
| `motion/content-feedback.spec.ts` | Scroll edge fades, loading reversals, avatar source changes, and retained material and layout during foreground changes |
| `motion/layout-size.spec.ts` | Translated labels and wrapping copy during expansion, overview copy resizing independently of the material sample, compact Dock clipping and selection alignment, component density changes, state attributes and subtree exclusions, late nested targets during streamed updates, card and visible surface size motion, nested label isolation and terminal root opt-out |
| `motion/motion-hierarchy.spec.ts` | Motion section and category switching, scene transitions, language group reversal without snapshots, single-line labels through locale motion settlement, translated navigation marker alignment, system palette changes, reduced motion and token curve cursor travel |
| `materials/materials.spec.ts` | Document gradient anchoring and overrides, Solid opacity and contrast, Glass tier paint and reduced transparency, adapter/portal paint, Prose and focus |
| `materials/material-scopes.spec.ts` | All nine parent/child material combinations, unknown and removed boundaries, all seven Surface Roles across Solid/Frosted/Glass in Light and Dark, selected hover separation, local Tabs material overrides and shared Glass edge ownership, Solid/Frosted navigation plate depth, Frosted non-optical isolation and nested blur suppression, contrast, reduced transparency state preservation, forced colors, and scroll stability |
| `materials/component-materials.spec.ts` | Component-level three-material integration across controls, forms, tooltip first-frame legibility and pointers, avatars, status plates, terminals, Prose, explicit Frosted surfaces, portaled dialog scope bridging, and zero Glass canvas on pure Solid/Frosted pages |
| `materials/glass-runtime.spec.ts` | One shared noninteractive renderer canvas, fixed placement, partial page capture with live edges, theme stability, context loss/restore, on-demand allocation (a pure Solid page keeps zero optical resources and releases them), runtime reduced transparency, forced colors and adapter lifecycle |
| `materials/glass-runtime-occlusion.spec.ts` | Glass edge hit testing during motion, pointer-transparent surfaces, local CSS recovery, wheel and touch scrolling, long jumps and stacking changes |
| `materials/glass-form-controls.spec.ts` | Aurora Glass field elevation, local rims on compact controls and status plates, radio outlines, body blur and unchecked feedback under WebGL; light and dark shell geometry and shadow continuity through startup, bounded search and segmented control blur during Explorer hover and pointer exit |
| `accessibility/layout.spec.ts` | Control size, badge scale and mixed-script centering, focus order, table caption placement, viewport layout in both adapters, split pane vertical ratio and horizontal stack thresholds, and container visibility ranges |
| `accessibility/layout-query.spec.ts` | Container breakpoint boundaries, sibling and nested scopes, and base-only fallback in both adapters |
| `accessibility/action-focus.spec.ts` | Native keyboard rings clear on pointer presses and return with Tab; interactive surfaces keep shadow feedback without moving under reduced motion; hover examples respond to pointer, keyboard and touch without leaving the page; custom rows and code tabs share feedback across materials |
| `accessibility/layout-preset-motion.spec.ts` | Application shell, JSON layout, Layout primitives, and Split pane trajectories, shadow clearance, mid-flight reversal, viewport cancellation, and reduced motion in both adapters |
| `accessibility/layout-schema.spec.ts` | Vue and React schema preset, container layout, allowlisted action, and retained keyboard focus |
| `accessibility/app-shell.spec.ts` | Page region placement and opt-in stacking, stable form and focus in both adapters, and scoped reflow path clearance, mid-flight reversal and reduced motion |
| `accessibility/contrast.spec.ts` | WCAG contrast floors for text roles and action variants, stable button and link labels across materials, interaction and host resets, and control fills against the canvas and nested surfaces with and without transparency |
| `playground/playground-preview-motion.spec.ts` | Matching startup and pending preview geometry, skeleton fades, interactive Glass previews during navigation crossfades, retained content during loading, document and ready-preview entrances, stale chunk isolation, failed-preview recovery, browser history, and reduced motion |
| `playground/playground.spec.ts` | Explorer disclosure and specimen search, theme and layout continuity on reload, preview persistence and reading position, browser history and deep links, drawer focus, responsive shell overflow |
| `materials/corner-geometry.spec.ts` | Round and Continuous comparison, native fallback, per-control radius overrides, nested contours, capsule exceptions, selection plates, skeletons, text highlights, section icons and portal scope changes |
| `materials/material-switching.spec.ts` | Standalone backdrop isolation, nested control blur and fixed positioning on text selection and pointer exit, three-material desktop and touch switching, specimen form/zoom/scroll continuity, last-request-wins, appearance snapshot cleanup, local sampling pauses, embedded table paint, scrolling and paginating long inherited tables in Vue and React, Solid status and selection |
| `playground/playground-stage.spec.ts` | Library home and framework setup, demo destinations, material comparison and Surface editor navigation, focused stage canvas, background picker and persistence through Docs startup, specimen move handle and Home recentering, preview zoom, wheel zoom around the pointer, magnified pan without clipping the shadow, chrome and heading above a magnified preview |
| `playground/playground-explorer-previews.spec.ts` | Each Explorer deep link opens one nonempty, independently sized preview; representative unrelated sibling previews stay unmounted |
| `playground/playground-specimens.spec.ts` | Markdown article composition, full-width prose underline geometry, material switching and typography, specimen title hierarchy, and focused and QA galleries |
| `playground/playground-colors.spec.ts` | Primitive and semantic color previews, token overrides, and gallery overflow |
| `playground/playground-standards.spec.ts` | Section tab press, keyboard focus and reselection, component and design directories, mobile drawer, bilingual search, scene links, keyboard feedback, API tables, shared preview state, Vue and React file selection and visual parity, history and reset, live Playground source and property edits, sandbox errors, same-document workspace navigation and local material changes |
| `playground/playground-composition.spec.ts` | Composition presets and reset without remounting, dynamic focus fallback, mobile composition drawer, preset geometry at representative widths in both languages, reduced motion, anchored overlay isolation and cleanup |
| `playground/playground-inspector.spec.ts` | Inspector edits shared with Button, Badge, SegmentedControl, Select, Checkbox, Tabs, Card and Dock |
| `playground/playground-shell.spec.ts` | Localized pre-paint and live layout alignment, isolated specimen frame, desktop and mobile toolbar, fixed sidebar headings and top and bottom fades, Giscus themes, direct Explorer leaves, React fixture link |
| `parity/parity.spec.ts` | Every React adapter renders, theme resolution, shared control names, email caret and validation, native password mask alignment and privacy, strict numeric drafts and resets, calendar week navigation, inline year/month navigation, motion, date bounds, and immediate day selection |

The cross-browser configuration runs forms, overlays and their layering,
context menu, navigation, segmented control, surfaces, motion, parity, and
engine-neutral material tests for scope resolution, switching, paint and
component integration. `@chromium-materials`
excludes Chromium-specific tier and media-emulation probes from that
configuration. The separate SwiftShader suite runs under Linux Chromium: CI
runs `@optics-smoke` for Glass-impacting changes, and publication requires that
smoke on the publication commit. Run the full diagnostic suite on a remote
rendering host, including the scrolling DOM and canvas repaint cases. An
optical pass does not replace manual visual acceptance.

For document scrolling, run `bun scripts/dev/trace-document-scroll.ts BASELINE_URL CANDIDATE_URL [width] [light|dark]`
on that host against equivalent pages with the same data. Compare long prose
and 25/50-row tables separately, keeping other packages constant when measuring
one change. The diagnostic reports per-frame geometry reads, draw calls, hit
tests and intervals, CDP script time, Paint clip areas and raster tasks. Paint
areas can overlap. A frame interval over 50 ms is counted separately. These
measurements are not a visual check or a release threshold.

These specs import the `test` fixture from `tests/support/e2e.ts`, which keeps navigation on `domcontentloaded` and then waits until the document height is stable for ten animation frames. The Design Lab mounts its specimen backdrops after DOM ready, and Firefox's scroll anchoring can move a control between Playwright's scroll and the dispatched click, aiming it at a neighbouring row.

Readonly choice checks also scroll each target into a stable position before forced
pointer input. The force option is needed for `aria-disabled` controls, but it also
bypasses Playwright's usual stability and hit-target checks.

Tests that assert an animation opt into `reducedMotion: 'no-preference'` rather
than inheriting the cross-browser suite's reduced-motion default. To exercise
keyboard focus release, open the menu with the keyboard, assert that focus
enters it, and then let the engine choose the next Tab stop.

## Commands

| Command | Scope |
| --- | --- |
| `bun run check` | Sequential quality gates, typecheck and all unit/contract tests |
| `bun run test` | Workspace unit tests plus repository tooling tests |
| `bun run test:e2e` | Build, then Chromium desktop and touch browser specs; desktop baseline cases run once |
| `bun run test:e2e:cross-browser` | Firefox and WebKit interaction specs |
| `bun run test:glass:optics` | Software-rendered Aurora Glass optical diagnostics |
| `bun run check:test-registry` | Browser spec and registry agreement |

`tests/support/e2e.ts` owns the shared browser adapters and fixture helpers. Add a new spec only when it covers a module that no existing spec owns, and register it in the table above in the same change. `bun run check:test-registry` rejects a spec that is missing from this table, a table row whose spec file is gone, and a cross-browser entry that is not registered.

## Check runner

`bun run check` executes `scripts/check.ts`. The runner runs every stage sequentially without stopping at the first failure, then prints a PASS/FAIL summary with durations and totals. Full stdout and stderr go to per-stage files in the printed temporary log directory; failed stages include exit codes and standalone rerun commands. Any failed stage produces a nonzero overall exit code. Individual check scripts and `release:check` remain independently callable.

The stages cover Biome auto-fix, text integrity, source language, documentation standards, Stylelint, Tailwind usage, material standards, component contracts, component layout, framework parity, component requests, test registry, changeset targets, typecheck with builds, and all unit and contract tests.
