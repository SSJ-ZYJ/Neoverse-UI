# Release verification records (2026-10-20 to 2026-10-25)

Status: historical

Retired process records moved out of [Releasing Neoverse UI](../../../docs/releases/releasing.md), which keeps
only the current gates and automation. These runs predate the pixel suite's removal and
the 0.5.0 release; every count, run ID and screenshot baseline below is a dated snapshot.

## Batch A baseline audit (2026-10-25)

- Validated source based on local `dev` `f35c566` plus this audit's non-visual
  fixes. The one unpushed commit remains unpushed; no versioning or publication ran.
- Isolated Windows (Bun 1.4.4) and native Linux/WSL (Bun 1.4.0) both passed
  `release:check`, including lint, all workspace typechecks/unit/contract tests,
  builds and eight local-tarball clean-consumer JS/CSS/type smokes.
- `verify:published` initially failed because candidate-only Echo/React exports
  were required from npm 0.3.0. Separating those assertions from the published
  baseline preserved candidate checks; official-registry installation then passed
  for all eight packages on both platforms.
- Non-update Playwright runs: Windows **112 passed**, Linux **94 passed**, zero
  failures. Both covered `terminal-composition`, `terminal-surface`,
  `terminal-resize`, `terminal-theme-contract`, `react-parity` and
  `component-interactions`; Windows additionally covered `control-identity`,
  `dock-language-proportions` and `react-theme`. No screenshot baselines changed.
  This was targeted coverage, not a rerun of the full visual suite.
- Linux ran on Arch/WSL using Playwright's Ubuntu 24.04 fallback Chromium build;
  it is local native Linux evidence, not a new GitHub Actions run. The latest
  successful remote Linux/Windows run remains
  [40107362521 at 34bd4a1](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/40107362521).
- Neoverse-Doc retained UI 0.1.0. Three tarballs were replaced only by exact npm
  versions with identical SHA-512 integrity. Frozen installation, typecheck and
  production build passed (93 HTML pages, 72 Mermaid assets); generated Giscus
  source CSS was restored after the build. Remaining historical artifacts still
  block standalone clean-checkout installation; see [consumer audit](consumer-dependency-audit-2026-10-25.md).

Historical record: the 2026-10-20 repair corrected Maple Mono's invalid double
`format()` descriptor. Browsers previously discarded its source, so Linux
machines without Maple Mono NF CN rendered terminal text in the Chinese sans
fallback. Font loading and equal narrow/wide glyph advances remain part of manual
terminal acceptance. The screenshot baseline workflow from that period has been
retired with the rest of the pixel suite.

Historical local CI verification on 2026-10-20 (screenshot suite, now retired):

- `bun run release:check` passed, including all eight clean-consumer package smokes.
- Native Ubuntu 24.04.5 / Playwright 1.60.0 Chromium ran all three non-update
  shards: 744 passed, 4 flaky (passed on the existing CI retry), 68 conditional
  skips, zero failures. The four remaining flakes were navigation/action
  timeouts; this does not establish a flake-free suite.
- Windows passed the 62-case interaction gate and all 86 screenshot cases without
  retries or snapshot updates. Both platforms' bounded Controls images were
  reviewed; no baseline exceeds 16,384 pixels in height.
- The final 816-case suite partitions into 272 cases per shard with no missing or
  duplicated cases. The count increase comes from splitting existing Controls
  screenshots and responsive overflow permutations, not reducing coverage.
  Actionlint accepted the workflow.

These are local CLI/browser results, not a successful remote GitHub Actions run.

## Local preparation evidence (2026-10-20)

- `bun run verify:packages`: all eight packages passed the clean-consumer JS/CSS/type smoke.
- An isolated copied workspace with Motion requiring `@neoverse-ui/tokens@^99.0.0`
  was rejected before local overrides could hide the incompatible packed range.
- The real registry command returned exit 1 for missing Overlay Runtime, with seven
  other names registered. Five simulated registry scenarios covered registered,
  missing, HTTP 503, network failure and mismatched metadata; only registered passed.
- Root `tsc --noEmit`, Biome checks of changed tooling, text integrity and shared
  contract/request checks passed. The release YAML parsed with the registry gate
  preceding packing. This is local CLI evidence, not a remote workflow execution,
  manual material acceptance, authenticated publisher audit, or publication.
