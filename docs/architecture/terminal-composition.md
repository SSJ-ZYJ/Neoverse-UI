# Terminal composition

Status: adopted

[Chinese](../zh-CN/architecture/terminal-composition.md)

Neoverse-UI provides a **terminal presentation**, not a shell emulator or command runtime.
The prompt is a text line rather than a form-field surface: translucent Aurora Glass stays on the
outer `UiTerminalSurface`; the editor itself has no border, fill, shadow or rounded box.

## Vue example

```vue
<script setup lang="ts">
import { ref } from 'vue';
import {
  type TerminalPromptSegment,
  UiTerminalEcho,
  UiTerminalLine,
  UiTerminalPrompt,
  UiTerminalSurface,
  UiTerminalTranscript,
} from '@neoverse-ui/vue';

const command = ref('');
const history = ref<{ text: string; segments: readonly TerminalPromptSegment[] }[]>([]);
const segments = [
  { id: 'host', label: 'neoverse', tone: 'host' },
  { id: 'path', label: '~/workspace', tone: 'path' },
  { id: 'branch', label: 'dev', tone: 'branch' },
] as const;
function submit(event: KeyboardEvent) {
  if (event.isComposing || event.key !== 'Enter' || !command.value.trim()) return;
  event.preventDefault();
  history.value.push({ text: command.value, segments: segments.map(segment => ({ ...segment })) });
  command.value = '';
}
</script>

<template>
  <UiTerminalSurface title="Workspace terminal">
    <template #status>Connected</template>
    <UiTerminalTranscript label="Terminal history">
      <UiTerminalLine text="Welcome to the workspace." />
      <UiTerminalEcho v-for="(line, i) in history" :key="i" :text="line.text" :segments="line.segments" />
    </UiTerminalTranscript>
    <UiTerminalPrompt
      v-model="command"
      label="Terminal command"
      :segments="segments"
      placeholder="type a command…"
      @keydown="submit"
    />
  </UiTerminalSurface>
</template>
```

- `UiTerminalSurface` composes an existing Aurora Glass surface with accessible title and action slots.
- `UiTerminalLine` renders strings as text, preserving copy/selection; `preformatted` handles ASCII banners separately.
- Preformatted lines and the context rows of `UiTerminalPrompt` and `UiTerminalEcho` use independent horizontal `UiScrollbar` overlays. Long rows scroll without moving the transcript or changing the native editor.
- `UiTerminalTranscript` uses a native scroll region with a `UiScrollbar` overlay and a nested live log. It follows new output only while at the bottom.
- `UiTerminalPrompt` owns a transparent **native** `<input>` that looks indistinguishable from inline terminal text. Do not use `UiInput` here. The prompt draws its own blinking caret in `--neoverse-terminal-cursor`. Password prompts keep native masking and position the caret with mask dots only. Selection, IME composition, `readonly`/`disabled` and forced colors hand the caret back to the browser. The prompt shares [form caret movement](form-control-contract.md): typing, deletion, clicks and keyboard navigation stretch the bar toward the new position, then the trailing edge catches up. Horizontal scrolling and `prefers-reduced-motion` place it directly at the insertion point. The prompt has a composable `segments` array (host, path, branch, runtime, time) or `#context` slot; `#segment="{ segment }"` customizes each segment's content while preserving the shared shape and colors. A text/password/search type, disabled, readonly, error and native attrs remain available. Focus is exposed to consumers via `ref.focus()`. Enter handling and IME composition are consumer responsibilities.
- `UiTerminalEcho` renders a recorded command as selectable, escaped text with no input, label or tab stop. Its `text`, `segments`, `symbol` and `error` reuse the live prompt's internal segment renderer, geometry and tokens; Vue `#segment` and React `renderSegment` customize the same chrome. Empty segments omit the context row. Preserve segment values when committing history rather than binding old entries to the current working directory. `UiTerminalPrompt readonly` remains a native input, not a transcript echo.
- Both light and dark themes expose all segment colors through `cssVariables.components.terminal`. The layered context colors derive from `--neoverse-color-accent-primary` and the theme's neutral/text roles; the caret follows the theme's primary accent in both themes, while the command marker keeps the brighter secondary accent in Dark and the existing `mint-700` palette role in Light for adequate contrast against the pale canvas. Light uses pale opaque context fills and dark uses deeper opaque fills, preserving flush rounded transitions without overlapping translucent colors. Branch, runtime and time foregrounds have separate semantic roles. Changing theme colors does not change the geometry or typography. No third-party fonts are bundled.
- Three full-height shade bands lead into flush, overlapping round caps. The context and next-line editor share the same monospace text size; the last cap stays inside the horizontally scrollable context on narrow screens. All shapes use CSS geometry, not Nerd Font private glyphs. Optional host, branch or runtime segments can be omitted without changing the join geometry.
- All terminal primitives use `--neoverse-font-family-code-maple`, which prefers the installed **Maple Mono NF CN** for both Chinese and Latin text. The regular Maple Mono Latin webfont is a fallback, not a replacement for the NF CN font. Consumers without an installed NF CN font can supply an `@font-face` for that family; otherwise the stack explicitly includes the shared Chinese sans fonts. The default code-font role outside the terminal remains independently configurable.
- The previous `UiInput appearance="terminal"` approach was removed. Regular form inputs retain the regular form appearance.

### Window chrome and expansion

`titlebar` accepts `default`, `auto`, `macos`, `windows` and `linux`. Automatic resolution waits until mount to preserve SSR hydration. macOS renders three decorative, non-focusable lights; other presets use a generic terminal icon. Closing and minimizing are not terminal operations.

The default header includes an accessible expand/restore `UiIconButton`. Omit `maximized` for an internal inline expansion, or control it and handle `windowAction` (Vue) / `onWindowAction` (React), whose only action is `maximize`. Inline expansion and restoration animate the actual body dimensions through Motion's `attachLayoutSizeMotion` and its spatial duration and easing. Only changes to `data-maximized` trigger this motion; streaming output does not. Interrupted transitions resume from the current dimensions, and reduced motion or viewport resize releases the animation. Consumers own viewport expansion, its animation and focus restoration; the same session remains mounted. `showExpand=false` hides the control. Use `maximizeLabel` and `restoreLabel` for localized accessible names. The `header` slot/property replaces the built-in header completely.

```vue
<UiTerminalSurface
  title="Workspace terminal"
  titlebar="auto"
  :maximized="expanded"
  @window-action="expanded = !expanded"
>
  <p>Ready</p>
</UiTerminalSurface>
```

### Prompt presets and icon integration

Set the same `preset` on `UiTerminalPrompt` and `UiTerminalEcho`. `tokyo-night` is the default rounded Powerline-inspired composition; `powerline` uses angular joins, `capsule` separates rounded segments, and `minimal` removes filled segments. These are presentation variants, not shell configuration or material overrides. Native editing, selection, IME and history behavior remain unchanged.

A segment accepts `icon` and `iconOnly`. Use `icon: 'auto'` for system identification; explicit labels and semantic tones are recognized first, then the OS, terminal host, and generic terminal fallback. Browser glyphs remain available by explicit name but are not automatic environment fallbacks. Automatic OS identification uses the Apple logo for both macOS and iOS; `ios` remains the explicit phone glyph. Prefer OS and distribution icons (`macos`, `windows`, `linux`, `ubuntu`, `debian`, `arch`, `fedora`, `android`, `ios`), then shell, runtime and context icons when useful. The built-in glyphs require no icon dependency.

To use an existing icon library, keep the segment data and override the segment contents via Vue's `#segment` or React's `renderSegment`. Resolve the icon with the library's helpers, then map it to an icon component from your own icon library. The slot replaces the complete segment contents: preserve the label or render it as visually hidden text when `iconOnly` is true.

```vue
<UiTerminalPrompt label="Command" :segments="segments" preset="capsule">
  <template #segment="{ segment }">
    <component :is="icons[segment.id]" aria-hidden="true" />
    <span :class="{ 'sr-only': segment.iconOnly }">{{ segment.label }}</span>
  </template>
</UiTerminalPrompt>
```

```tsx
<UiTerminalEcho
  text="git status"
  segments={segments}
  preset="capsule"
  renderSegment={(segment) => {
    const Icon = icons[segment.id];
    return <>{Icon && <Icon aria-hidden="true" />}<span className={segment.iconOnly ? 'sr-only' : undefined}>{segment.label}</span></>;
  }}
/>
```

Here `icons` is a consumer-owned mapping from segment IDs to imported icon components. For an Iconify-based project, install `@iconify/vue` or `@iconify/react` in the consumer (not Neoverse-UI), import `Icon` and use an icon-name mapping such as `{ host: 'mdi:linux', path: 'mdi:folder-outline' }`. In the Vue slot render `<Icon :icon="iconNames[segment.id]" aria-hidden="true" />` when a mapping exists; in React use `<Icon icon={iconNames[segment.id]} aria-hidden="true" />` with the same guard. Supply local icon data when offline or server-rendered icons are required. Use the same rendering function for live prompts and recorded echoes. Both adapters export `detectTerminalEnvironment`, `resolveTerminalTitlebar`, `matchTerminalSegmentIcon`, `resolveTerminalSegmentIcon`, `terminalSegmentIconNames` and `terminalSegmentGlyphs`. Environment information is presentation-only; it does not identify the actual remote shell or grant capabilities.

### Native editing and suggestions

In Vue, bind `ref="prompt"` to `UiTerminalPrompt` and use `prompt.value?.focus()`
to focus it. `prompt.value?.inputElement` gives you that instance's native
`HTMLInputElement`, not a shared editor. The element reference clears to `null`
on unmount. In React, pass a `ref` directly to the prompt to receive the input.

Read `selectionStart` and `selectionEnd` from the current editor to copy a range.
For a Vue paste action, call `setRangeText(text, start, end, 'end')` on the editable
input, then dispatch a bubbling `input` event on it to update `v-model`, the caret
and the suggestion. The consumer manages clipboard permissions and command rules.

Set `busy` while a command runs. The same input keeps focus and its value, becomes
read-only and exposes `aria-busy`. Use `label` or `aria-describedby` for the command
status. A decorative spinner sits at the start of the editor, centered on the line,
regardless of symbol width. Both carets and the suggestion disappear until `busy`
clears. A separate `readonly` / `readOnly` setting remains in effect and does not
show a spinner by itself.

The optional `suggestion` prop is a full proposed value. The shared prompt displays only its
matching suffix in muted italic text, without changing the input value. It appears only while
focused at the end without a selection or IME composition, and is hidden for password,
readonly and disabled inputs. The overlay follows native horizontal scrolling and is excluded
from accessibility and text selection. Consumers own candidate selection, dismissal and
acceptance keys. XCA uses session completions/history and ArrowRight to accept.

Terminal text enables the font's `liga` and `calt` features. The native editor and
ghost prefix inherit the same settings. Ghost suffixes allow italic synthesis when a
consumer provides only a regular font face and disables synthesis globally.

## React example

```tsx
import { useState } from 'react';
import { UiTerminalSurface, UiTerminalTranscript, UiTerminalLine, UiTerminalEcho, UiTerminalPrompt, type TerminalPromptSegment } from '@neoverse-ui/react';

const segments: readonly TerminalPromptSegment[] = [
  { id: 'host', label: 'neoverse', tone: 'host' },
  { id: 'path', label: '~/workspace', tone: 'path' },
];

export function Terminal() {
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState<{ text: string; segments: readonly TerminalPromptSegment[] }[]>([]);
  return (
    <UiTerminalSurface title="Workspace terminal" status="Connected">
      <UiTerminalTranscript label="Terminal history">
        <UiTerminalLine text="Welcome to the workspace." />
        {history.map((line, index) => <UiTerminalEcho key={index} text={line.text} segments={line.segments} />)}
        <UiTerminalPrompt
          label="Terminal command"
          value={command}
          onValueChange={setCommand}
          suggestion="help --all"
          segments={segments}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.key !== 'Enter' || !command.trim()) return;
            event.preventDefault();
            setHistory(lines => [...lines, { text: command, segments: segments.map(segment => ({ ...segment })) }]);
            setCommand('');
          }}
        />
      </UiTerminalTranscript>
    </UiTerminalSurface>
  );
}
```

Put interactive React compositions in your application's client boundary. `context` and
`renderSegment(segment)` correspond to Vue's context and segment slots; `status` and `actions`
are ReactNode properties on the surface. A prompt ref targets its native input. See
[framework parity](framework-parity.md) for the new React adapters' validation scope.

## Visual inspiration and license boundary

The design is **inspired by** the [Starship Tokyo Night preset](https://starship.rs/zh-CN/presets/tokyo-night), especially its compact layered Powerline-like context and separate next-line command marker.

- [Starship](https://github.com/starship/starship) is ISC licensed, copyright © 2019–present Starship Contributors.
- The [Tokyo Night VS Code theme](https://github.com/tokyo-night/tokyo-night-vscode-theme), which Starship credits as inspiration, is MIT licensed.
- This UI contains independently authored CSS shapes, markup and semantic color mappings. No preset TOML, image, licensed font file, logo, screenshots or third-party source code are copied or redistributed. The names above are attribution, **not affiliation or endorsement**.
- If a future change vendors a Starship configuration, Tokyo Night theme source, Nerd Font or official assets, it must record their **exact** upstream license and copyright notices separately. This implementation avoids that dependency.

## Scope and validation

The terminal primitives handle presentation only. Shell parsing, authentication, command history, completion and XCA Boot → Dock animation remain in consumer projects. The prompt caret is a presentation overlay, not a simulated cursor engine: it renders only for a collapsed caret in an editable prompt and yields to the native caret for selection, IME composition, `readonly`/`disabled` and forced colors. Its cadence comes from the shared motion tokens, the breath animates opacity only so it keeps running under `prefers-reduced-motion` exactly like the native caret, and it stays solid while the visitor is typing.

XCA validates `UiTerminalPrompt` through its real command input, including ghost suggestions,
native selection/IME and existing Tab cycling (`tests/e2e/components/terminal.spec.ts`).
`UiTerminalEcho` is covered by the Vue terminal and React parity browser scenarios and
the XCA `terminal-shared-ui.spec.ts` / `terminal-visual-acceptance.spec.ts` consumer scenarios:
recorded host/path snapshots, light/dark at desktop/narrow widths, text selection,
one native editor, accessible live log and transcript following. Windows and Linux screenshot
baselines include both live and recorded prompts. React has browser-fixture evidence,
not real-product consumer evidence. Existing four terminal primitives retain their
Stable status; the echo remains Consumer Validation rather than being auto-promoted.

Local CR-20261024-7E4A21C9 evidence: Vue adapter suite (75 passing), React adapter suite
(38 passing), Windows and native Linux terminal/React browser scenarios (50 passing
on each platform without snapshot updates), and XCA shared-UI/visual/completion scenarios (17 passing without snapshot
updates). The eight package archives pass public export/type verification. XCA's
five Windows baselines and the UI's platform-specific baselines cover the echo cutover.

Package versioning and npm publication remain a separate step.
