# Form Control Contract

Status: adopted

[Chinese](../zh-CN/architecture/form-control-contract.md)

Neoverse-UI form controls share one state, accessibility, and styling contract across Vue and React. Native HTML controls remain the source of interaction semantics; the component layer adds the Neoverse material, geometry, state language, and framework bindings.

## State model

All canonical form controls use the same validation vocabulary:

| State | Contract |
| --- | --- |
| `validation="none"` | Default state. No validation emphasis is rendered. |
| `validation="error"` | Uses the danger semantic token and defaults `aria-invalid` to true. |
| `validation="warning"` | Uses the warning semantic token without marking the value invalid. |
| `validation="success"` | Uses the success semantic token without changing native validity. |
| `disabled` | Removes the control from interaction and uses disabled foreground/background roles. |
| `readonly` / `readOnly` | Keeps the control focusable and form-submittable while preventing value mutation. |

An explicit consumer-provided `aria-invalid` always wins over the validation-derived default.
Error, warning, and success draw a 1.5 px outer ring at the default token size.
It does not change field geometry or replace the keyboard focus indicator.
Pointer focus remains editable without the keyboard focus ring. Tab navigation
retains a visible ring.

## Shared controls

The canonical control set is:

- `UiInput`, `UiTextarea`, and `UiSelect` for text and selection input. The host `class` and `style` land on the textarea shell, so a width constraint keeps the resize handle, edge treatment and shadow attached to the visible field.
- `UiCheckbox`, `UiRadioGroup`, and `UiSwitch` for choice input.
- `UiNumberInput`, `UiSlider`, `UiInputGroup`, and `UiOTPInput` for stepped, ranged, composed, and segmented entry. They reuse the same validation vocabulary, disabled/readonly blocking, and `aria-invalid` precedence. `UiInputGroup` paints the same material field surface as a standalone input, once across the control, prefix, and suffix. It never owns a value.
- `UiSearchBox` for search text and optional consumer-owned filters.
- `UiField` for label, description, required marker, control placement, and validation message composition.

In dark Aurora Glass, text fields, selectors, and individual code cells retain the color of dark backdrops while limiting highlights for legible text.

Text fields, including the editors in `UiCombobox`, `UiMultiSelect`, `UiNumberInput`,
`UiOTPInput` and `UiCommand`, use the same blinking caret as the terminal prompt.
It stays solid during typing and follows the active code cell or query as it moves.
Password fields keep their native masking and autocomplete. Only mask dots, never
the password, enter the caret overlay or its motion state. Email fields keep
`type="email"`, native validation, autocomplete and the mobile email keyboard.
`UiInput type="number"` keeps the native number field, constraints and step
buttons. The shared caret follows the displayed draft, including a minus sign
or trailing decimal point, even when the submitted value omits it.
Both field types track clicks, edits and arrow keys. If a word jump or a touch
keyboard's tap adjustment leaves the insertion point unknown, the native caret
takes over until the next known position. Text selection, IME composition and
forced colors keep the browser caret. Readonly and disabled fields do not paint
an insertion caret.

Typing, deletion, clicks and keyboard navigation all stretch the caret toward the new insertion point. It moves horizontally on the same row and follows the direct path between rows in a textarea. The leading edge arrives first and the trailing edge catches up. Each new edit or reversal starts from the currently painted shape, without queuing the previous movement. The glide token caps the duration. Scrolling and reduced motion place the caret directly at the insertion point. Verification codes still advance one cell at a time without a stretch between cells.

Choice controls preserve native `input` elements. Checkbox and Switch use native checkbox state; RadioGroup uses native radio inputs grouped by `name`. The visual control is a sibling presentation layer and does not replace browser semantics.
Choice fills and radio dots fade at their full size. Pressing a Switch nudges
its circular thumb toward the center without widening it. Reduced motion
skips the nudge and places the thumb directly at the selected end.

The transparent choice input explicitly fills its visual row; `inset: 0` alone
does not stretch replaced checkbox inputs in WebKit. This keeps visible choice
text inside the native hit area without changing the painted control's size.
Mouse-focus policy remains browser-owned; keyboard focus and Space activation
are tested separately from pointer activation.

Slider keeps a native range input for each handle. A scalar slider uses
`ariaLabel` or its visible `label` as the input name; a range appends the
endpoint labels to that name. `inputId` associates an external label with the
first input, and `ariaValueText` can describe a scalar value with its unit.
Use `step="any"` to preserve fractional changes without fixed-step rounding or
tick marks. Slider and Progress share a neutral capsule track. The Slider fill
matches the selected segment in SegmentedControl: a translucent tint and gradient
on Aurora Glass, a flat selection color on Solid and Frosted. Progress retains
its accent fill.
The Slider uses a compact circular thumb without a persistent halo, short ticks, and a visible keyboard focus
ring. Its fill follows the native handle without a transition delay. The thumb remains opaque and neutral across all three materials, without
material-specific gradients or backdrop filters.

## Framework bindings

| Contract | Vue | React |
| --- | --- | --- |
| Text value | `v-model` | native `value/defaultValue/onChange` |
| SearchBox query | `v-model` (`modelValue` / `update:modelValue`) | `value` / `onValueChange` |
| SearchBox filters | `#filters` | `filters` (`ReactNode`) |
| SearchBox filter label | `filterLabel` | `filterLabel` |
| Checkbox / Switch value | `v-model<boolean>` | `checked/defaultChecked/onChange` plus `onCheckedChange` |
| RadioGroup value | `v-model<string \| number>` | `value/defaultValue` plus `onValueChange` |
| Readonly | `readonly` | `readOnly` |
| Validation | `validation` | `validation` |
| Field association | `control-id` | `controlId` |

Framework-specific binding syntax is intentionally preserved. Contract parity means equivalent semantics and visual states, not identical prop spelling where the host framework already has a native convention.

Vue Input and Textarea use composition-aware native `v-model` behavior: unfinished
IME text is not committed to the model or overwritten by unrelated consumer
rerenders. `UiInput` with `type="number"` still emits string values.
React text inputs retain native `value/defaultValue/onChange` and composition
events; consumers should use the framework's own composition conventions.
Vue model state remains consumer-owned; an omitted model is not a separate
uncontrolled/default-value API. React native Input/Textarea support uncontrolled
`defaultValue` and native form reset.

Vue `UiInput` also updates `v-model` when autofill changes the text and fires only
`change`. The value stays a string, including leading zeros in one-time codes.
A matching `change` after `input` does not emit another model update. Native
listeners still receive the original events. Writing to the DOM without firing
either event does not notify the model.

Select is a controlled selection component in both adapters: Vue uses
`modelValue`/`update:modelValue`, React uses `value`/`onValueChange`. Neither promises
an uncontrolled `defaultValue` mode. A rejected update does not change the displayed
selection or hidden submitted value. ArrowDown/ArrowUp on the trigger open the
listbox and focus its selected enabled option, falling back to its first/last
enabled option. Arrow keys, Home and End navigate enabled options; Escape closes
and restores trigger focus. Disabled/readonly controls do not accept changes.
SSR-stable IDs associate the combobox and listbox through `aria-controls`.

Form popovers follow the [document overlay layer](overlay-contract.md#top-layer-behavior).
Combobox and MultiSelect keep a gap between adjacent options, even when both are selected.
Adding or removing a MultiSelect tag keeps the field's slots in motion: new tags
fade in, removed tags fade in place, and the remaining tags and input glide to
their new positions. Reduced motion places every change immediately.

`UiCombobox` matches labels, descriptions, and keywords by case-insensitive
substring by default. `filterOption(option, query)` replaces that predicate
for nonempty queries. The callback receives the original casing with leading
and trailing whitespace removed. Empty queries show all options. With
`allowCustom`, an exact existing label is not offered as a custom value,
even if the custom predicate excludes that option.

Filtering an open Combobox or MultiSelect animates the listbox height and
moves retained options to their new positions. New options fade in place.
Selection marks in both controls and Select transition independently of the
option label. Reduced motion applies these changes immediately.

The calendar header offers direct year and month selection in the same dialog.
Choosing a year opens the month grid; choosing a month opens the day grid. Each
transition zooms the outgoing grid away and brings the next grid into focus
inside the stationary panel. Moving to another month also transitions the day
grid, including when keyboard navigation crosses a month boundary. Text fades
before the panel collapses.
Both view changes and dismissal are immediate when reduced motion is requested.
The supported range is January 1, 1970 through December 31 of next year; `min`
and `max` can narrow it. Browsing or dismissing the calendar does
not change the field value. Choosing a day immediately commits `YYYY-MM-DD`
and closes the dialog.

Give each `UiField` a unique `controlId` and pass its `controlAttrs` directly
to `UiDatePicker` (`v-bind="controlAttrs"` in Vue, `{...controlAttrs}` in React).
The trigger button receives `id` and `aria-describedby`, so the label activates
the matching button and the description and validation message remain linked.
`aria-controls` points to a separate calendar ID. Neither a disabled nor a
read-only trigger opens the calendar. A read-only trigger remains focusable.

`UiDatePicker` infers the first column of the calendar from `locale`, or the
environment's locale when it is omitted. `firstDayOfWeek` overrides it with a
number from `0` (Sunday) to `6` (Saturday). Home and End use the same week
boundary as the displayed calendar.

## Number entry

By default, `UiNumberInput` reports parsed numbers as you type. Blur or Enter
restores the model for incomplete text and clamps and formats parsed numbers.
To keep the exact spelling instead, bind a string with `v-model:draft` in Vue
or `draft` and `onDraftChange` in React. An empty string also enables this mode.

Each edit reports the raw text, then the numeric result through `v-model` in
Vue or `onValueChange` in React. Empty, incomplete, nonfinite or out-of-range
input yields `null`. For a number within `min` and `max` (inclusive), the
optional `validateDraft(raw, value)` predicate can reject the spelling or
value. For example, `raw => /^\d+$/.test(raw)` rejects `1e2` even though it
parses as 100. Block submission when the result is `null`; a named native
input still submits its text.

Blur and Enter leave controlled text untouched. Arrow keys and step buttons
still apply `step`, bounds and `precision`, then report the formatted draft
and its validated result. To reset, replace the draft and numeric state
together, even if the last valid number has not changed.

## Time entry

`UiTimePicker` edits a local 24-hour time. Bind a string with `v-model` in Vue
or `value` and `onValueChange` in React. Use `name` for form submission and
`inputId` for a label. The input emits partial edits, formats `0935` as
`09:35` and pads a single hour before a colon. A nonempty invalid value shows
an error after blur. The application owns required fields, dates and time zones.

The clock opens two scrollable listboxes at the current time, or `00:00` for
empty or invalid input. Scroll, tap a row, or use Arrow Up, Arrow Down, Home
and End to adjust the draft. Each mouse wheel tick moves the column under
the pointer by one row without moving keyboard focus. Both columns wrap
independently in either direction. Hours cycle between 23 and 00, and
minutes cycle between 59 and 00 without changing the hour. Home and End
still go to the first and last values.

Clicking a row or turning the wheel smoothly centers the target unless
reduced motion is enabled. Further ticks redirect the active glide without
restarting it. Enter or Done commits the latest target as `HH:mm` even
during the glide. Cancel, Escape and outside dismissal discard the draft.
Disabled and read-only controls cannot open the picker. Localize the input,
trigger, wheels and actions with
`ariaLabel`, `adjustLabel`, `hourLabel`, `minuteLabel`, `cancelLabel` and
`confirmLabel`.

## Search composition

`UiSearchBox` reuses the grouped field surface for a native `input` with fixed
`type="search"` and an inline clear button. Native input attributes such as
`id`, `name`, `placeholder`, `aria-label`, and data attributes go to the input.
Class (`class` in Vue, `className` in React), style, and the local
`data-neoverse-material` scope apply to the wrapper. Give the input an accessible
name with an associated label or `aria-label`.

The string query is consumer-controlled and defaults to empty when omitted.
`disabled`, `readonly` / `readOnly`, and `validation` apply to the search
input; an explicit `aria-invalid` takes precedence. The clear button appears
only for a nonempty editable query and returns focus to the input after
activation. Its accessible name is `clearLabel`, which defaults to `Clear search`.
Enter in the query retains native form submission.

Optional filters are arbitrary controls inside a dropdown that starts closed.
Click or tap the query input, or press ArrowDown in it, to open the dropdown
without moving focus. Focusing the input alone does not open it. The trailing
filter button toggles the dropdown with click, tap, Enter, or Space, even when
the query is disabled or readonly. `filterLabel` names both the button and the
dropdown's `group`, defaulting to `Filters`. The button exposes the open state
with `aria-expanded` and references the group with `aria-controls`.

Tab moves through the controls in DOM order without a focus trap. An outside
press or focus moving outside the field and its filter overlays closes the
dropdown without pulling focus back. Escape first closes an open nested Select
listbox, then closes the filter dropdown and returns focus to the input or
filter button that opened it. Once both are closed, Escape in the input clears
a nonempty editable query. Escape does not interfere with IME composition.

The filter group follows the [document-layer placement](overlay-contract.md#top-layer-behavior)
and [anchored motion](overlay-contract.md#shared-element-motion) contracts.
Consumers own filter values and their disabled or readonly state. Opening or
closing the dropdown and clearing the query do not reset filters. SearchBox does
not create a form, own search data, run matching, or fetch results.

## File upload

`UiFileUpload` validates files locally. By default it accepts matching files up to
the remaining `maxFiles` limit and reports the rest. With `rejectBatchOnOverflow`,
it checks the original batch count before type or size. If the batch does not fit,
every file receives a `count` rejection. Neither selection nor a value change
fires. Multiple mode counts existing items; single mode allows at most one new
file, replacing the previous selection only on success. The native picker stays
single and cancellation leaves the selection intact.

`formatRejection(rejection, limits)` replaces the default English alert text. It
receives the file, reason (`type`, `size`, or `count`) and default message, plus
the selection's `accept`, `maxSize` in bytes, `maxFiles` and `existingCount`.
Changing the locale can reformat the current alert without repeating validation.
Identical messages appear once. Return an empty string to omit a message when
providing accessible feedback elsewhere. Vue `reject` and React `onReject` still
receive all original rejections. Decoding, cropping and upload remain application
responsibilities.

## Field composition

`UiField` does not run validation and does not own application state. It only composes:

1. an optional label associated through `controlId`,
2. an optional description,
3. the control slot/children,
4. an optional validation or help message,
5. the required and disabled presentation state.

Consumers remain responsible for validation rules, message content, form submission, and server errors.

Field transitions help and validation text without delaying changes to
`aria-describedby`. FileUpload transitions file rows and rejection feedback
without delaying file selection or removal events. Reduced motion skips both
transitions.

### Accessible control bindings

Field renders description and message nodes with IDs derived from `controlId`, or an SSR-stable framework ID when no control ID is supplied. `descriptionId` and `messageId` can override those defaults.

Vue's default scoped slot exposes `{ controlAttrs }`; React accepts function children `(controlAttrs) => ReactNode`. The public `FieldControlAttrs` / `UiFieldControlAttrs` contains:

- `id` when `controlId` is supplied,
- `aria-describedby` for currently rendered descriptions and messages,
- native `required` and `disabled` when those Field flags are true.

Consumers bind/spread these attributes onto the actual control. Field does not clone arbitrary children or silently propagate state; ordinary children remain supported. A description/message removed from the field also leaves its association. Consumer-provided extra description IDs must be merged explicitly. Validation state is still passed to the control independently.

### Form reset

Native names and values determine submission. Vue `v-model` and React controlled state remain consumer-owned during a form reset; consumers must reset that state explicitly. React uncontrolled native choice inputs use browser `defaultChecked` and form-reset behavior. Field has no independent value model or reset engine.

React Switch exposes its native checkbox `checked` state through `role="switch"` without duplicating it in `aria-checked`. This keeps the accessible state correct after native form resets and consumer rerenders, following the [WAI-ARIA Switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/).

## Styling ownership

Form geometry, state colors, choice-control dimensions, Switch geometry, and Field spacing are token-owned under `components.formControl`. Tailwind component CSS consumes those tokens. Framework adapters must not introduce hard-coded geometry or independent color recipes.

The public contract follows:

```text
Token -> form-control.css -> Vue/React adapter -> unit contract -> Playground -> consumer validation
```

A new form control must enter the Component Contract Matrix in the same change that exports it.
