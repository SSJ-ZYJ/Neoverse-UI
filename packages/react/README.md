# @neoverse-ui/react

[Chinese](README.zh-CN.md)

## Install in a React application

Use `react` and `react-dom` 19.x. The adapter provides the same [public components](../../docs/architecture/README.md#vue-components) as Vue, with [React state and event bindings](../../docs/architecture/framework-parity.md).

```sh
bun add @neoverse-ui/react
```

Import the compiled stylesheet once in `src/main.tsx` or your framework's root layout:

```ts
import '@neoverse-ui/react/index.css';
```

Import components by name in your `.tsx` files:

```tsx
import { UiCard } from '@neoverse-ui/react';

export default function Settings() {
  return <UiCard>Project settings</UiCard>;
}
```

The stylesheet includes shared variables, motion, material styles and component utilities. If you compile your own [Tailwind CSS 4 theme](../tailwind/README.md#tailwind-css-4), omit `index.css`.

Static content can render on the server. In a React Server Components application, put `'use client';` at the top of the module that owns state, hooks or event handlers.

[Interactive form example](../../README.md#react) · [Theme and material](../../README.md#theme-and-material) · [Localized Glass tier names](../tokens/README.md#aurora-glass)

## Layout and motion

React and Vue share the CSS-first layout primitives `UiGrid`, `UiGridItem`, `UiStack`, `UiContainer`, `UiSplitPane` and `UiAppShell`, plus the declarative motion wrappers `UiReveal`, `UiStagger` and `UiCollapse`. Both adapters export `useScopedLayoutReflow`, `useSharedElementTransition` (with `sharedElementAttrs`) and `useLayoutWidthMotion`; see [architecture](../../docs/architecture/README.md#responsive-layout-primitives) and [Motion](../motion/README.md).

## Forms and overlays

```tsx
<UiField controlId="email" label="Email" description="Release notifications" message={emailError} required>
  {(controlAttrs) => (
    <UiInput {...controlAttrs} type="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} validation={emailError ? 'error' : 'none'} />
  )}
</UiField>

<UiCheckbox checked={notifications} onCheckedChange={setNotifications} name="notifications">
  Release notifications
</UiCheckbox>
<UiPopover trigger="Details" ariaLabel="Project details"><p>Project details</p></UiPopover>
<UiDropdownMenu trigger="Actions" ariaLabel="Project actions" items={actions} onSelect={onAction} />
```

Field function children receive `UiFieldControlAttrs`: supplied control ID, `aria-describedby` for rendered descriptions/messages, and native `required`/`disabled` flags when enabled. `descriptionId` / `messageId` override SSR-stable defaults. Spread these on the control and explicitly merge any consumer description IDs. Ordinary children continue to work without automatic rewriting. Field does not validate values or reset controlled state.

Checkbox/Switch accept native `checked/defaultChecked/onChange` plus `onCheckedChange`; RadioGroup uses `value/defaultValue/onValueChange`. Controlled form resets must synchronize consumer state; uncontrolled native choice inputs preserve their browser reset behavior. `readOnly` prevents value changes while retaining focusability.

`UiInput type="number"` renders themed up/down buttons while retaining the native numeric input, keyboard arrows, and `min`/`max`/`step` constraints. `incrementLabel` and `decrementLabel` localize their accessible names (defaults: `Increase value` / `Decrease value`). Button changes trigger native input/change events and controlled `onChange` updates. With `step="any"`, buttons change the value by 1 and retain its fractional part. Disabled and readOnly inputs disable both buttons; forwarded refs still target the input.

`UiTimePicker` binds a 24-hour time string with `value` and `onValueChange`. See [time entry](../../docs/architecture/form-control-contract.md#time-entry).

`UiSearchBox` binds the query with `value` and `onValueChange` and accepts filter controls through `filters`. See [search composition](../../docs/architecture/form-control-contract.md#search-composition).

Popover is non-modal; DropdownMenu supplies menu keyboard navigation. Both accept `open/defaultOpen/onOpenChange`, disabled state and placement, and share the Overlay Runtime with Select.

```tsx
import { UiAction } from '@neoverse-ui/react';

<UiAction href="/docs">Open docs</UiAction>
```

For framework routing components, use `asChild` so the router keeps ownership of navigation while Neoverse UI owns control geometry, material, state, and focus styling.

## Dock

`UiDock` is a reusable floating-navigation shell. Pass navigation content through `children` and optional mode/language controls through `trailing`; route data and active state remain consumer-owned. `navigationIndicator` defaults to `true`, using the same measured shared indicator as `UiControlSurface`. `shape` is `rounded` (default) or `pill`, matching the shell, navigation items and moving selection; use `UiSidebar` for vertical navigation. Use `UiNavigationItem` children to supply the active marker.

For bottom navigation, set `layout="stacked"` on `UiDock` and pass the icon through the `UiNavigationItem` `icon` prop. Each link shows its icon above the label. Set the Dock width to fill a container or let it grow with the number of links. The default `inline` layout keeps the icon beside the label.

```tsx
<UiDock aria-label="Primary navigation" trailing={<LanguageControl />}>
  {navigationItems}
</UiDock>
```

Use `const { selected, navigate } = useDockSelection(activeRoute)` for pending feedback. Call `navigate(id, () => router.push(path))` for ordinary clicks. Only the latest request can clear the selection override. Pass `widthMotionKey={locale}` to `UiDock` for inline label changes.

## Cards

```tsx
import { UiCard } from '@neoverse-ui/react';

<UiCard as="article" surface="subtle" id="related-reading">
  Related reading
</UiCard>

<UiCard as="a" href="/docs/chapter" surface="glass-elevated">
  Open chapter
</UiCard>
```

`UiCard` adds shared card geometry and a Surface preset while forwarding native or routed root attributes. Content layout and navigation behavior remain with the consumer.
## Native buttons

```tsx
import { UiButton } from '@neoverse-ui/react';

<UiButton ref={buttonRef} variant="ghost" size="sm" surface="none" onClick={copy}>
  Copy
</UiButton>
```

`UiButton` accepts native button attributes and React 19 refs, defaults to `type="button"`, and supports `primary | secondary | ghost | danger | success | warning | accent`, `sm | md | lg`, `stretch`, `leading`, and `trailing`. `loading` sets native disabled and `aria-busy` while retaining the label. An explicit `aria-busy` is preserved when not loading. Icon-only children require an accessible label from the consumer.

## Icon-only controls

```tsx
import { Settings } from 'lucide-react';
import { UiIconButton } from '@neoverse-ui/react';

<UiIconButton label="Open settings" variant="ghost" size="sm" onClick={openSettings}>
  <Settings aria-hidden="true" />
</UiIconButton>

<UiIconButton as="a" href="/settings" label="Settings" surface="none">
  <Settings aria-hidden="true" />
</UiIconButton>
```

`UiIconButton` requires an accessible `label`, preserves native button attributes and refs, and also supports native anchor destinations. `disabled` or `loading` disables native buttons; disabled links lose their destination, leave the tab order, and cancel activation. Its compact geometry comes from the shared component stylesheet.
## Status notices

```tsx
import { UiNotice } from '@neoverse-ui/react';

<UiNotice as="aside" variant="warning" action={<a href="/guide">Read the guide</a>}>
  Check this requirement before continuing.
</UiNotice>
```

`UiNotice` mirrors the Vue adapter with `neutral | info | success | warning | danger` variants, a `div | aside | section` root, forwarded native attributes, and an optional action region. It supplies the status surface; content semantics, icon, heading, and action behavior stay with the consumer.

## Presence

Leaving branches become inert. Pass `failsafeMs` to `UiPresence` or `useUiPresence(open, { failsafeMs })` to bound the exit wait. `contentReveal` fades only foreground nodes marked `data-neoverse-content-reveal`. `UiEmptyState` marks its content; mark the foreground inside a card yourself.

```tsx
import { UiPresence } from '@neoverse-ui/react';

<UiPresence show={open} variant="pop" origin="top">
  Panel content
</UiPresence>
```

`UiPresence` retains children during the shared exit animation and unmounts when it finishes, with a token-based timeout fallback. `useUiPresence(open)` exposes `mounted`, `leaving`, and `ref` for consumer-owned markup; bind the Motion `nv-appear` / `nv-vanish` classes and preset attributes when using the hook directly. Presence hooks and interactive consumers belong in a client boundary. The presets and reduced-motion behavior are owned by `@neoverse-ui/motion`.

## Navigation and segmented selection

`UiControlSurface` groups arbitrary controls with optional `trailing` content. `UiNavigationItem` supplies accessible `label`, `icon`, `active`, `compact`, `indicatorPlacement`, and disabled link/button semantics. It supports `asChild` with a routed element, like `UiAction`.

`UiSegmentedControl` uses `options` with `value`, `label`, optional `disabled` and `ariaLabel`. Bind `value/onValueChange`, or use `defaultValue` for internal state. ArrowLeft/ArrowRight wrap through enabled choices; Home/End select the endpoints. Disabled states prevent changes. A controlled parent can reject updates without changing the selected value. `shape` is one geometry contract: `pill` keeps the well, options and slider pill; `rounded` keeps a rounded-rectangle well and derives the options and slider concentrically. Never pair a rounded well with pill options/slider, a pill well with rounded options, or override only one layer's radius. A host trailing tray that carries the segmented control adopts the same shape.

Set `variant="icon-label"` to show an option's icon beside its text when space permits. `onOptionSelect` receives the selected value and its button for pointer, keyboard and drag selections. Use the button as a theme reveal origin; `onValueChange` still receives just the value.

## Feedback and presentation

- `UiBadge`: `variant` (neutral/info/success/warning/danger), `size` (sm/md/lg), and label children.
- `UiStatusIndicator`: `status`, `size` (sm/md), `pulse`, `loading`, and label children.
- Spread `useAnchoredTooltip()`'s `triggerProps` on the trigger and `tooltipProps` on `UiTooltipSurface` while `activeTrigger` is set. See [tooltip surface](../../docs/architecture/overlay-contract.md#tooltip-surface).
- `UiSkeleton`: `variant` (text/title/avatar/circle/rect), `effect` (shimmer/pulse/none), `width`, `height`, rectangular `radius`, and optional `lines` for typography-matched `1lh` line-box placeholders. Numeric dimensions use CSS pixels.
- `UiStatCard`: `label`, `value`, optional `unit`, `trend`, `footnote` and `surface`; label/value/trend/footnote accept ReactNode content.
- `UiDistribution`: supply `label` and `items` with a unique `id`, a `label`, a nonnegative `value` and an optional `tone` per item. A ring shows the total, or an empty track when all values are zero. For overlapping categories, use `variant="bars"` to compare against the largest value without adding the counts.
- `UiProfileCard`: supply `name` and optional `src`, `subtitle`, `description` and `tone`. Use the `status` and `actions` props for status and independent controls. Choose `row` (default), `column` or `responsive` for `layout`; the last switches to a column when the `nv-layout` container reaches `lg`. Wrap an avatar in `ui-profile-avatar` with the same `data-tone` for a standalone preview.
- `UiDetailList`: pass a `div` with a `dt` and a `dd` for each pair. Use `align="center"` for rows with controls or `variant="grid"` for automatic columns. Set `inset` for a recessed background. Add `ui-section-title` to a heading with a leading SVG, optionally with `ui-section-title--success` or `ui-section-title--neutral`.
- `UiTimeline`: `items`, `ariaLabel`, and optional `renderItem({ item, index })`.
- `UiStepFlow`: `items` with pending/current/complete state, `ariaLabel`, `renderItem`, and `renderStatus`.

## Terminal and scrollbars

Omit `target` or pass `undefined` for document scrolling. For a client-only document `UiScrollbar`, inline `scrollbarCriticalCss` in the server head only when native rails are always hidden. Navigation and content growth refresh the rail without a route key.

For both document and local scrolling, `orientation` accepts `"vertical"` (default), `"horizontal"` or `"both"`. Enable native overflow on the chosen axes, for example `overflow: auto` with `orientation="both"`.

For a local vertical rail, declare `const [viewport, setViewport] = useState<HTMLElement | null>(null)`. Attach `ref={setViewport}` to a focusable, labeled `overflow-y: auto` element and place `<UiScrollbar target={viewport} />` beside it. Make them the only children of a `position: relative` wrapper sized to the scrolling element. While the ref is `null`, the rail stays inactive without taking over the document. The local rail tracks resize and child changes independently of document scroll locks. Set `nativeOnly` to keep only the native scrollbar.

[Terminal composition](../../docs/architecture/terminal-composition.md) includes a React example. `UiTerminalSurface` accepts `titlebar` (`default | auto | macos | windows | linux`), `maximized`, `onWindowAction`, `status` and `actions` content. `UiTerminalTranscript` follows output only while the reader is at the tail, and retains a nested accessible log. `UiTerminalLine` renders escaped text or children.

`UiTerminalPrompt` uses `value/defaultValue/onValueChange` and preserves native `onChange`, keyboard/composition events and an input ref. `suggestion` displays only a matching ghost suffix while focused at the end. `TerminalPromptSegment` `icon` (`auto` or OS-first, shell or runtime preset) and `iconOnly` render built-in SVG glyphs automatically, while `context` and `renderSegment(segment)` customize context content. The live prompt and echo accept the same `preset`; see the terminal composition guide for external icon libraries. Command execution and accepting suggestions belong to the application.

`UiTerminalEcho` displays escaped recorded `text` with the same `segments`, `symbol`, `error` state and built-in or `renderSegment` chrome as the live prompt, without an input or tab stop. Capture segment values when committing history so later directory changes do not rewrite old prompts.

`UiScrollbar` supports `autoHideMs` (1200), `minThumbRatio` (0.1), `refreshKey`, and `hideNative` (true). Set `autoHideMs={0}` to keep the rail visible while content overflows. It supports track seeking and pointer dragging, preserves native keyboard scrolling and restores native-scrollbar ownership on unmount. The document rail renders on the server with `data-hide-native`, so a server-rendered rail removes the native bar on the first paint instead of after hydration; `hideNative={false}` keeps the native bar.
