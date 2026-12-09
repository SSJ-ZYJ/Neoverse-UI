# apps structure

Read this file before changing the Design Lab. Global constraints are in [AGENTS.md](../AGENTS.md); browser test ownership is in [docs/testing/README.md](../docs/testing/README.md).

```text
apps/playground/
  dev/                      Vite-only development hooks and isolated hot update tests
  src/index.ts              Bun.serve shell, /frame document, health endpoint, port selection
  src/main.ts               Vite browser entry: Vue app, shell styles, Glass mount
  src/react-fixture.tsx     React runtime fixture entry
  src/app/                  App root, document shell, pre-paint startup, lazy loading, asset wait
  src/runtime/              framework-neutral theme, material, glass, preferences and scroll engines
  src/content/              localized bilingual copy and locale resolution
  src/features/
    workspace/              shell layout, toolbar, FPS indicator, board and overview hero
    explorer/               family tree, component page links and bilingual labels
    inspector/              page Inspector panel, package owners and control fields
    docs/                   reading canvas shared by the shell and the isolated frame
    stage/                  page inspection stage, zoom/pan, stage background and section chrome
    specimens/              declarative specimen/composition session engine and editable definitions
    catalogue/              family, page and frame-gallery registry metadata
  src/catalogue/            domain-grouped frame QA galleries and page previews
    foundations/            colors, typography, prose and token tables
    layout/                 spacing, radius, border, density and shadow
    materials/              Solid, Frosted and Aurora Glass matrices, comparisons, cards and surfaces
    motion/                 motion tokens, presence, disclosure, transitions and page choreography
    controls/               buttons, actions, segmented control, navigation, breadcrumb and dock
    forms/                  inputs, selects, choices and form contract fixtures
    overlays/               dialog, drawer, popover, dropdown, context menu and toast/tooltip
    feedback/               badges, status indicators, notices and skeletons
    display/                data display, tables, tabs, empty state and scrollbar
    content/                GFM code blocks, alert callouts and divider showcases
    terminal/               terminal composition and transcript scenes
    compositions/           shared workspace scenes, contract lab, parity and Giscus preview
  src/fixtures/             Vue/React text-control and React runtime contract fixture sections
  src/tests/                Playground unit tests (covered by bun test src/tests)
  src/styles/               shell CSS and Playground-only token overrides
  src/assets/               wordmark and site icon
  vite.config.ts            development routes, hot updates and production browser bundles
```

## Responsibilities

- The Playground is a consumer and a contract host. It demonstrates components; it is not a second component library and its helpers are not public API.
- `labDomains`, `labFamilies` and `familyPages` are the single Explorer taxonomy. A family only groups pages under its domain; every page is one component, content pattern or deliberately composed scene. Docs and wide comparison pages (`canvas: 'docs'`, optional `width: 'wide'`) use `features/docs/LabDocsPage` without the right Inspector; interactive component pages use the Stage with its tools and Inspector. Legacy `labModules` are frame-only QA galleries and must never re-enter the Explorer.
- Keep `app/startup-canvas.ts` equal to the docs page hashes; the pre-paint shell reads it before the catalogue can load, and the unit suite checks it against the registry.
- Page specimens select material through public `UiSurface`, `UiCard` or `UiControlSurface` props, or through `data-neoverse-material` scopes. Do not attach Aurora Glass implementation classes directly to specimens.
- The Inspector derives package ownership from `contracts/component-matrix.json`; show Vue and React package names once per page rather than duplicating adapter metadata in the registry.
- `catalogue/compositions/contract-lab.ts` derives component maturity, visual status, runtime validation and framework parity from `contracts/`. Do not maintain a handwritten component inventory.
- `runtime/theme-runtime.ts` and `runtime/material-runtime.ts` are the single theme and material resolvers for `/`, `/frame` and `/react-fixture`. `runtime/preference-segments.ts` derives material options and names from `materialCatalog` in `@neoverse-ui/tokens`.
- Interaction specimens expose stable `data-contract-state` and `data-specimen-state-row` markers for automation. These attributes are test instrumentation, not package API.
- Specimens render at the normal consumer root size and without extra CSS zoom. Component `scale` or `size` props are opt-in and must be visible in the example.

## Rules

- Commands come from `apps/playground/package.json`. The root `bun run dev` builds and starts the Vite dev server and CSS watcher; do not start a second server on an occupied port.
- The shell uses `PORT` (default 3000) and selects the next available port. Playwright starts its own server on `NEOVERSE_UI_PLAYWRIGHT_PORT` (default 3200) or reuses an existing one.
- Register each page renderer on its existing `labSpecimens` entry and add the page id to exactly one `familyPages` list in `features/catalogue/family-pages.ts`. Keep frame QA galleries and stable fixture anchors in `catalogue/<domain>/`; the shell never mounts a gallery for a page. A docs page renders through `features/docs/LabDocsPage` in the shell and `/frame` alike.
- Keep each directory under `src/` within the scale budget (15 soft / 25 hard) and avoid generic bucket names (`utils`, `helpers`, `common`, `misc`).
- Shell CSS belongs in `src/styles/`; shared component styling belongs in `packages/tailwind`. Do not fix a shared component from the shell.
- Composition scenes compose public components and shared primitives. Do not rebuild a component's DOM or interaction in a scene — no local code-block tabs or copy controls, progress bars, navigation selection plates, or dialog shells. Change the scene structure or content instead of duplicating component internals.
- Browser checks assert observable behavior and deterministic geometry or contrast contracts. Optical acceptance remains manual against [Material standards](../docs/architecture/material-standards.md).
