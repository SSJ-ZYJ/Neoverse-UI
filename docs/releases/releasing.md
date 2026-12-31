# Releasing Neoverse UI

Status: adopted

Neoverse UI publishes the following public packages under the npm `@neoverse-ui` organization scope:

- `@neoverse-ui/tokens`
- `@neoverse-ui/motion`
- `@neoverse-ui/overlay-runtime`
- `@neoverse-ui/glass-runtime`
- `@neoverse-ui/tailwind`
- `@neoverse-ui/vue`
- `@neoverse-ui/react`
- `@neoverse-ui/giscus-theme`

`apps/playground` is an internal workspace and is never published.

The published baseline is [0.7.1](#071-release-record). Release labels are not
shared package versions. Use the version for each package you import.

Earlier baselines remain as dated records:

- [0.7.0 release record](release-0.7.0.md).
- [0.6.1 patch record](release-0.6.1.md), published 2026-12-22.
- [0.6.0 release record](release-0.6.0.md), published 2026-12-09.
- [0.5.0 release record](release-0.5.0.md), published 2026-12-05.
- [0.3.1 / 0.4.0 coordinated release](../../.agents/notes/archives/release-0.3.1.md),
  published 2026-11-05.
- [0.3.0 release notes](../../.agents/notes/archives/release-0.3.0.md), published
  2026-10-21.

## 0.7.1 release record

Published on 2026-12-31 after [PR #23](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/23)
and [Version Packages #24](https://github.com/SSJ-ZYJ/Neoverse-UI/pull/24).
The [release workflow](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/52787864270)
published all eight packages. This release adds local overlay scrollbars,
continuous corners and radius presets, optional tab selection and reselection,
and custom rendering of the selected Code Block variant.

| Packages | Previous | Published |
| --- | --- | --- |
| Vue, React | 0.7.0 | 0.7.1 |
| Tokens, Tailwind, Overlay Runtime | 0.6.0 | 0.7.0 |
| Motion | 0.5.0 | 0.5.1 |
| Glass Runtime | 0.4.0 | 0.4.1 |
| Giscus Theme | 0.2.2 | 0.2.3 |

**Breaking change:** `^0.7.0` accepts the adapter update despite the removal
of native scrollbar styling. Update direct dependencies together and replace `.scrollbar-immersive` with
[`UiScrollbar`](../../packages/tailwind/README.md#scrollbars) or keep the native
rail. Remove `railInset`, `trackMargin`, `thumbMinLength`, `thumbBorderWidth`
and `thumbHoverBorderWidth` overrides from `cssVariables.components.scrollbar.immersive`
and the corresponding CSS variables. For a local rail, pass the scrollable
element as `target`, or `null` while it mounts. Omitting `target` selects the document.

## Release preparation versus publishing

Normal development and release-candidate preparation may create Changesets, run quality gates, build packages, and verify package contents. Those steps do not publish anything.

The following commands are versioning or publication operations and must only run during an explicitly approved release:

```sh
bun run version
bun run release:pack
bun run release
bun changeset version
bun changeset publish
npm publish
```

Do not run them merely to validate a release candidate.

Before an automated OIDC release, also run the read-only first-publication gate:

```sh
bun run check:release-registry
```

It queries only the official npm registry for every public workspace package and reports
`registered`, `bootstrap-required` (HTTP 404), or `unavailable` (network/metadata error).
Missing packages and unverifiable responses return a nonzero exit code. The report lists
the local version and direct runtime dependents so a missing package cannot be hidden
by the all-local package smoke test. This online check is deliberately separate from
the offline-capable `release:check`; the automated `pack` job runs it after browser
verification and before packing.
It does **not** verify npm permissions, Trusted Publisher configuration, or approve publication.

On 2026-10-20 this check found seven registered packages and
`@neoverse-ui/overlay-runtime` requiring bootstrap, with Vue and React as dependents.
On 2026-10-21 all eight names were registered, including Overlay Runtime at 0.2.0;
its name no longer requires bootstrap for the 0.3.0 release. This does not establish
that its Trusted Publisher identity is configured correctly.
The terminal token request was delivered and archived on 2026-10-23 after published
Tokens 0.3.0 contents and XCA-Portal's accepted local `file:` consumption were verified.
The user accepted local/npm Token parity without changing dependency sources; see
[terminal token acceptance](../../.agents/notes/archives/acceptance-2026-10-20-terminal-tokens.md) and the
[archived resolution](../../contracts/component-requests/archive/CR-20261010-2A6D0E6E.json).

## Release gates

Before any npm publication, the repository must pass:

```sh
bun install --frozen-lockfile
bun run release:check
bun run test:e2e
git diff --check
bun changeset status
```

`release:check` runs non-mutating Biome checks, text/style/Tailwind checks,
typechecks, tests, and build. It verifies every public package, rejects leaked
`workspace:` protocols and source/test/playground artifacts, and checks that
packed internal runtime dependency ranges include the corresponding workspace
release versions before installing local overrides. Local overrides prove
package usability, not npm availability. The full Playwright gate must also
finish with zero failures; conditional skips must have a documented design
reason. The release workflow runs these browser gates before packing.

Package verification installs the artifacts in a temporary clean consumer.
Use Node.js 24 for this gate: it loads the public JavaScript entries through
the native ESM loader and renders a React action with `react-dom/server`.
CSS entries are resolved to files, not executed as JavaScript. TypeScript
checks the installed declarations under both `NodeNext` and `Node16` without
`skipLibCheck`. Vue's build bundles the declarations from `vue-tsc` so Node
consumers do not need Vue-specific resolution for `.vue` imports.

`verify:published` selects API checks from each package's exact manifest version.
Registry packages at 0.3.1 or later must expose React parity, Vue `UiTerminalEcho`,
the React terminal header type, Glass material names and the new token-map entries.
Tokens 0.4.0 and later additionally validate the three-material catalog and
public surface selection.
After Tailwind 0.6.0, the clean consumer also runs the installed `neoverse-ui-boundary`
command. After Glass Runtime 0.4.0, the installed fragment shader must match the
release source used for optical acceptance.
Published 0.3.0 packages retain their older API baseline. Local tarballs always
exercise the new assertions, including before manifest versioning. Both modes
run the native Node, CSS, and TypeScript checks above. Published mode also
verifies exact versions and the resolved dependency graph. Future API additions
must extend this shared, version-aware baseline rather than remain excluded from published verification.

Run release gates in an isolated checkout/copy when another `bun dev` is active.
The development watcher intentionally writes readable CSS to the same `dist`
paths as production builds; concurrent writes can replace a minified package
artifact during verification. Do not stop a user's development service or relax
package checks to accept that race. Exclude `dist` and `*.tsbuildinfo` together
when preparing a clean validation copy, then install with the frozen lockfile.

The repository and all public packages use the Star And Thank Author License 2.0 (SATA). It has no SPDX identifier, so package metadata records `SEE LICENSE IN LICENSE` and every package ships the root `LICENSE` unchanged. `scripts/release/verify-packages.ts` verifies the public package metadata and package contents before release.

### CI and browser checks

CI and Release call `.github/workflows/verify.yml` on their exact checked-out commit.
CI handles PRs and `dev` pushes without an open PR. Both workflows classify changed
paths into documentation, metadata, source quality, and rendered UI impact.
Ordinary documentation and the dated process material under `.agents/notes/` run
metadata checks without build or browser work, so `check:docs` validates their
status lines and links; the Linux aggregate check still runs. Changesets,
archived component requests, and CI config changes take the same metadata gate.
Contract-matrix documentation and non-browser quality scripts run source
verification, but not Playwright. Unknown file types conservatively select both
source and browser gates.

When a pull request selects browser checks, Firefox and WebKit run alongside
Chromium against the same verified build. The Linux aggregate requires all
six shards per engine to pass. Standalone `dev` pushes and ordinary manual CI
runs do not add Firefox or WebKit.

For an on-demand run, dispatch **Cross-browser smoke** or select
`cross_browser_only` in **CI**. Use six shards per engine for a full run
because each job has a 20-minute limit. The weekly run starts on Mondays at
02:00 UTC on the default branch. Publication still checks both engines against
the fresh `main` build before packing.

CI and Release install the Bun version declared in the root `package.json`.
Cross-browser smoke uses the official Ubuntu 24.04 Playwright image, with Firefox
headed under Xvfb for WebGL and WebKit headless to avoid a Linux display-backend
crash in native View Transitions. Both run the full interaction matrix. The
image supplies browser binaries and system libraries, so shards do not depend
on package mirrors during setup. Update the image tag and digest alongside
`@playwright/test`. Standalone and scheduled runs build once and distribute
the result to the shards.

Release also scopes ordinary `main` pushes, but does not repeat a browser matrix
that already ran: CI gated the pull request that produced the commit, and Release
repacks that exact tree. Once mode selection succeeds with a mode other than
`publish`, Release skips its own `verify` job entirely if
`.github/scripts/ci-evidence.mjs` confirms that
this commit is the one GitHub recorded as landing a pull request on `main`
(`merge_commit_sha`) and that the pull request head has a completed, successful
`CI` pull-request run. That skip assumes the protected `main` branch stays strictly
up to date, so the merged tree is the tree CI tested; the lookup fails closed, and
a direct push, a bypassed or failing CI run, or an API error all keep the
verification. Without that evidence, Release runs the browser checks its own change
scope selects, because the browser matrix is then the only proof of the rendered
UI. In `publish` mode, Release reuses source quality, Chromium, Windows, and
SwiftShader results only when a completed same-repository CI run passed every
required job for the identical Version Packages PR tree and CI recorded the
tested tree hash. The evidence check also requires the landed merge's second parent to be the tested head and that head
to be based directly on the merge's first parent. Missing jobs, changed trees,
unsupported merge shapes or unverified runs keep the full release checks.
Release always builds fresh artifacts on `main`; Firefox and WebKit use that
build before packing. Package registry checks, npm approval, and verification
against the official registry still run as before.
A `version` run creates or updates the Version Packages PR only after scoped
verification succeeds or the landed pull request provides reusable CI evidence.
Changesets policy changes also run package checks; editing release-note entries
does not force unrelated browser checks. Publication automation remains opt-in.

Linux runs `release:check` once for source changes. It uploads the built package
and Playground assets when browser shards run or a release needs to pack them.
Ubuntu 24.04 runs the complete Chromium suite in four `desktop` shards and two
`mobile` shards. Windows runs its keyboard, overlay, and theme checks in two
shards across both projects for UI-impacting changes or publication. Each shard
downloads the same validated build and runs two workers.
`Verify workspace (Linux)` checks the jobs selected by change scope.
`Verify workspace (Windows)` requires both Windows shards when browser checks
are selected. Publication reuse requires both aggregate checks and every
individual shard to pass.

These OS jobs do not run equivalent browser workloads. In failed run
[39412200952](https://github.com/SSJ-ZYJ/Neoverse-UI/actions/runs/39412200952),
Linux ran 718 browser cases while Windows ran 62. Release quality took 68 seconds
on Linux versus 107 seconds on Windows; the Linux bottleneck was its 21m35s full
browser step, including two retries of deterministic screenshot mismatches. The
current CI retry budget is one attempt: a second retry only tripled the cost of
failures that reproduce identically.

The browser suite keeps no screenshot baselines. `tests/e2e/` asserts observable
behaviour plus the deterministic rendering contracts (control sizes, target size,
text contrast, material-tier wiring), while the optical look of Aurora Glass is
verified by manual acceptance against [Material standards](../architecture/material-standards.md)
before release.

Run the browser suite the same way CI does:

```sh
bun install --frozen-lockfile
bun run build
bunx playwright install --with-deps chromium
bunx playwright test
```

Failed Linux shards and Windows browser checks upload `test-results/` and the
HTML report with shard/attempt-specific artifact names. There are no screenshot
baselines to update: a rendering change is accepted manually against
[Material standards](../architecture/material-standards.md).

## Changesets

Code changes that affect a public package must include a Changeset:

```sh
bun changeset
```

Choose the affected packages and the appropriate SemVer bump. Commit the generated `.changeset/*.md` file with the code change.

For the 0.2.0 line, breaking changes from 0.1.x use a `minor` bump because every public package is still pre-1.0. The migration contract is documented in [migration-0.2.0.md](../../.agents/notes/archives/migration-0.2.0.md).

For 0.7.1, review the [scrollbar migration](#071-release-record) after
[Migrating from 0.6.x to 0.7.0](migration-0.7.0.md).
For 0.6.x, use the [0.6.0 migration guide](migration-0.6.0.md) with the
[0.6.1 patch record](release-0.6.1.md). Earlier upgrade paths are
[0.5.0](migration-0.5.0.md) and [0.3.1 / 0.4.0](migration-0.3.1.md).
Consumers from 0.2.x first apply the [0.3.0 migration requirements](../../.agents/notes/archives/migration-0.3.0.md).

When an internal runtime fix is required by its adapters, include the runtime
and both adapters in the same release. The `updateInternalDependencies: "patch"`
policy raises the adapters' dependency floors when Changesets versions that release.

During release-candidate work, validate the pending release plan with:

```sh
bun changeset status
bun run check
bun run verify:packages
```

Do not run `changeset version` until the release is explicitly approved.

## Automated release flow

After release changes land on `main`, `.github/workflows/release.yml` uses Changesets to select one of three modes:

- `version` — create or update the **Version Packages** pull request.
- `publish` — verify, pack, and publish versions that have not reached npm yet.
- `none` — no release work is required.

The version script runs `changeset version` and then refreshes `bun.lock`, so workspace versions used by Bun packing stay aligned with the versioned package manifests.

## First publication of a package

A package that has never existed on npm needs an initial publication before npm Trusted Publisher settings can be attached to it.

All eight names were registered when checked on 2026-10-21. The following procedure
is for future missing package names, not a requirement to republish Overlay Runtime
0.2.0. A missing package has no Trusted Publisher yet; do not try to bootstrap an
entire dependency graph through OIDC.

During an explicitly approved release:

1. Run `bun changeset status`, obtain approval for versioning, and review the resulting
   Version Packages changes (including `bun.lock` and internal SemVer ranges).
2. Run `bun run release:check` and the browser gates on those exact versioned artifacts.
   Confirm Overlay Runtime is public, SATA licensed, and uses the official registry.
3. Obtain approval for the exact initial package/version/artifact and authenticate
   against the official registry. Publish only the verified Overlay Runtime artifact,
   not the whole dependency graph or an arbitrary workspace source directory.
4. Confirm that exact version exists in the registry, then configure its Trusted
   Publisher with the identity below. Recheck the other seven packages' identities.
5. Require `bun run check:release-registry` to pass, review the `npm` Environment and
   automation variables, then approve the ordinary release for the remaining packages.
6. After publication, verify registry versions and installation without local overrides
   before release tags or consumer upgrades. Only then record terminal-token delivery.

The registry check is safe during RC preparation; authentication, permission changes,
versioning and publication are not. A failed registry check is a release blocker, not
permission to bootstrap automatically.

Never use an install mirror as the publication endpoint.

## npm Trusted Publishing

After a public package exists on npm, configure a Trusted Publisher for that package with:

- GitHub owner: `SSJ-ZYJ`
- Repository: `Neoverse-UI`
- Workflow filename: `release.yml`
- Environment name: `npm`
- Allowed actions: direct npm publication in addition to staged publication when required by the Changesets workflow

Then configure GitHub:

1. In **Settings → Actions → General**, allow GitHub Actions to create and approve pull requests so the Version Packages PR can be maintained.
2. Create an `npm` Environment. Add a required reviewer if publication should always require explicit approval.
3. Add the repository variable `NPM_TRUSTED_PUBLISHING_ENABLED=true` only after every public package, including newly introduced ones, has its Trusted Publisher configured.
4. Add `RELEASE_AUTOMATION_ENABLED=true` only after first-publication prerequisites are complete and the version/release plan is approved.

The `main` ruleset must require both Linux and Windows aggregate checks from the CI
caller (`Verify workspace / Verify workspace (Linux)` and
`Verify workspace / Verify workspace (Windows)`). Confirm their exact names in the
latest PR check runs before configuring them. CI runs on documentation PRs as well,
so required contexts cannot remain pending because the entire workflow was filtered.

Versioning and publication stay dormant until `RELEASE_AUTOMATION_ENABLED` is enabled;
verification still runs on every `main` push. The publication job additionally requires
`NPM_TRUSTED_PUBLISHING_ENABLED=true` and uses OIDC instead of a long-lived `NPM_TOKEN`.

For a new package, keep publication gated by the `npm` Environment and do not merge
a publish-ready change to `main` before bootstrap is approved and complete. Existing
enabled variables are not evidence that a newly added package has a publisher.
Inspect their actual values and environment reviewers; do not change them as an RC check.
If preparation requires suspending automation, obtain approval for that configuration
change rather than relying on documentation defaults.

The registry gate blocks the automated `pack` job while any package name is missing.
It cannot bootstrap packages or inspect authenticated npm publisher settings. A green
registry report must still be paired with explicit Trusted Publisher and environment
review. npm OIDC requirements and publisher fields are documented in the
[official Trusted Publishing guide](https://docs.npmjs.com/trusted-publishers/);
the split Changesets v2 actions are designed for Changesets v3 and support the
workflow's publish-plan and packed-artifact handoff.

## Subsequent releases

After Trusted Publishing is enabled, the normal path is:

```text
feature/fix + changeset
        → main
        → Version Packages PR
        → review + merge
        → release workflow verifies package contents
        → npm Trusted Publishing
        → Git tags + GitHub Releases
```

Do not run `npm publish` directly from individual workspace source directories. The release path verifies the exact public package contents first; internal public-package dependencies remain explicit SemVer ranges in the published manifests.

## Changeset validation and release completion

`bun run check:changesets` uses the Changesets parser to validate YAML, bump types
and workspace package names. Private-only records are rejected because private
workspace versioning is disabled. Empty records and mixed public/private records
are accepted. This check runs before mode selection, in `release:check`, and in the
local `check` command; CLI regression tests run with `bun run test:release-tools`.

In publish mode, Release runs the reusable Linux quality gate, downloads that
verified build, checks registry prerequisites and packs it; the browser matrix is
repeated only when the commit has no confirmed CI evidence. Outside publish mode,
a commit whose CI evidence is confirmed skips the release verification entirely.
The `npm` Environment then gates OIDC publication. Version PRs use conventional
`chore(release): version packages` titles and commits.

After publication, `bun run verify:published` must pass. This is also an automatic
step after the publish action. It polls the official registry every 10 seconds for
up to five minutes, allowing exact versions, `latest` tags and tarballs to propagate.
Missing versions/tarballs, stale tags and transient registry errors are retried;
authentication failures and incorrect package contents fail immediately.
It checks official tarball origins and internal runtime ranges, then installs all eight packages from
the official registry without local overrides. The existing JS/CSS/TypeScript smoke
is reused, and resolved internal package versions must match the release plan.
Check the tag and GitHub Release for each package in the publish plan. Only after
registry verification succeeds, record the published versions, version PR and
release run in the candidate's release record. Update the published baseline and
remove candidate labels from the migration guide, its translation and their links.
Do not rerun versioning to retry a failed publication: investigate the failed job
and actual registry state.

An npm package name being registered is not proof of publishing authorization, and
a successful version-mode workflow is not proof that the publish job ran. Consumer
upgrades and request delivery evidence remain separate from this library release.
