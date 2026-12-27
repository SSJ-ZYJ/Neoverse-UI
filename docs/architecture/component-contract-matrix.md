# Component Contract Matrix

Status: adopted

The material role none identifies layout-only components that apply no surface
recipe. It cannot be combined with another material responsibility.

The component matrix is the maturity baseline for the current Neoverse-UI source. The machine-readable source of truth lives in `contracts/component-matrix.json`; this document explains the policy and presents the current state.

## Contract pipeline

Every public component must move through the same contract pipeline:

```text
Token -> CSS Contract -> Framework Adapter -> Unit/Contract Test -> React Runtime -> Visual Validation -> Consumer Validation
```

A Playground specimen is useful evidence, but it does not by itself make a component Stable.

## Tracks

- **Canonical Shared**: core framework-shared components. Vue and React adapters are both required and must stay contract-compatible.
- **Consumer Driven**: framework adapters are added when a real consumer needs them. Both adapters are now available for the current public component set; consumer-driven status still records the origin of these components.

## Maturity

- **Stable**: required adapters are stable, unit coverage exists, the component is covered by release visual checks, and at least one real consumer validates the contract.
- **Consumer Validation**: the implementation is usable and tested, but real consumer validation or release-gate visual coverage is still incomplete.
- **Partial**: one or more required contract layers are incomplete.

Column values:

- **Tokens / CSS / Vue / React / Unit**: `Stable`, `Partial`, or `—`.
- **Runtime**: `Validated` means the React adapter is exercised in the real browser runtime fixture; `Pending` means the React adapter exists but still relies on static/unit coverage; `—` means there is no React adapter.
- **Visual**: `Release` means covered by the Playwright release gate (end-to-end behaviour); `Playground` means represented in the Design Lab but not yet a release-gate contract. The field records coverage depth, not screenshot comparison.
- **Consumer**: `Validated` means a real Neoverse consumer exercises the API; `Pending` means validation is still fixture/Playground-only.

## Current matrix

| Component | Track | Maturity | Tokens | CSS | Vue | React | Unit | Runtime | Visual | Consumer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `UiButton` | Canonical Shared | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiIconButton` | Canonical Shared | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiAction` | Canonical Shared | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiSurface` | Canonical Shared | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiCard` | Canonical Shared | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiGrid` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiGridItem` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiSplitPane` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiStack` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiContainer` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiAppShell` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCheckbox` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiRadioGroup` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiSwitch` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiField` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Validated |
| `UiInput` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTextarea` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Pending |
| `UiSelect` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTable` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Pending |
| `UiDisclosure` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Pending |
| `UiTabs` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiAvatar` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiPagination` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiEmptyState` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiPresence` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiReveal` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiStagger` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCollapse` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiPopover` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Validated |
| `UiDialog` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDrawer` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiToast` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDropdownMenu` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiContextMenu` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Validated |
| `UiBreadcrumb` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Pending |
| `UiControlSurface` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiDock` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiNavigationItem` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiSegmentedControl` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiBadge` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiStatusIndicator` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiNotice` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTooltipSurface` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiSkeleton` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiScrollbar` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTerminalPrompt` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTerminalEcho` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTerminalSurface` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTerminalLine` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiTerminalTranscript` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiStatCard` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiDistribution` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiProfileCard` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDetailList` | Consumer Driven | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiTimeline` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiStepFlow` | Consumer Driven | Stable | Stable | Stable | Stable | Stable | Stable | Validated | Release | Validated |
| `UiSlider` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiNumberInput` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiInputGroup` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiSearchBox` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiOTPInput` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiProgress` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiSpinner` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDivider` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiTag` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiProse` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCodeBlock` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiTableOfContents` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiHoverCard` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiImagePreview` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCombobox` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiMultiSelect` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCommand` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiSidebar` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiScrollArea` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDataTable` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiTimePicker` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiDatePicker` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiTree` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiCarousel` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |
| `UiFileUpload` | Canonical Shared | Consumer Validation | Stable | Stable | Stable | Stable | Stable | Validated | Playground | Pending |

The existing Stable / Release / Consumer statuses above retain previously established Vue or shared-component evidence. They do not certify the newly added React adapters in real products. `reactValidation` in the machine-readable matrix separately records their browser runtime as validated and their release visual / real consumer validation as pending. See [framework parity](framework-parity.md) for scope and evidence.

`UiTerminalEcho` additionally has Vue/React prompt-context screenshots and XCA recorded-command consumer evidence. Its React `reactValidation.visual` is validated, while `reactValidation.consumer` remains pending; no real React product consumption or automatic Stable promotion is claimed.

The [2026-10-25 governance audit](../../.agents/notes/archives/consumer-validation-2026-10-25.md) separates the
evidence for every Consumer Validation component by framework. Vue Input/Select/Field
now have real Slides workflow evidence; Vue Popover has XCA menu evidence and Vue
TooltipSurface has real Neoverse Pulse data evidence. These update only the
aggregate consumer field, not React consumer validation or component maturity.
All 15 targets remain Consumer Validation; the Stable count remains 21.
React Breadcrumb's existing release screenshots were rerun and are explicitly
recorded in `reactValidation.visual`. No target has validated real React product
consumption. Four existing Consumer Parity screenshot records still omit the Echo
matrix row and fail on both platforms; they were not updated to hide that drift.

## Change policy

`UiInput type="number"` includes shared token-driven increment/decrement buttons in Vue and React. `tests/e2e/components/forms.spec.ts` covers bounds, steps, locked states, text/selection state and Field composition. Real Vue consumption is validated in Slides search and filters; real React product consumption and independent React form release visuals remain pending.

A new public component must be added to the matrix in the same change that exports it. Canonical Shared components cannot be marked complete while either Vue or React is missing, and every Canonical Shared React adapter must appear in the browser runtime fixture. A component cannot be promoted to Stable without release visual coverage and real consumer validation.

`bun run check:contracts` validates matrix schema invariants, public Vue/React export coverage, Canonical Shared parity, React runtime fixture markers, Stable maturity requirements, unit-test evidence for every `Stable` unit column, and the presence of a documentation row for every registered component. Unit evidence is the component name appearing in a Vue or React test file; it guards existence, not assertion depth.

Each machine-readable row also records its `material` responsibilities.
`inherited` means the component adds no independent plate in that presentation.
The roles are checked without promoting maturity or changing release/consumer
evidence. See [Material standards](material-standards.md#solid-material) for
role behavior, Prose and the Design Lab comparison route.
The matrix records material availability separately: Glass and Solid retain
existing evidence; Frosted is an experimental foundation and does not promote
any component or establish visual or consumer validation.


Material tiers, customization, component audit and hover/press policy: [Material standards](material-standards.md).
