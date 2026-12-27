---
'@neoverse-ui/react': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/tailwind': patch
'@neoverse-ui/motion': patch
---

Use the same blinking caret as a text field in Combobox, MultiSelect, NumberInput, OTPInput and Command search. Code cells keep the caret centered as focus advances. Long queries and terminal commands keep the caret visible at the end.

Password fields and terminal prompts now share the same blink while keeping native masking. Only mask dots enter the caret overlay.

Email fields share the same blinking caret while retaining native email validation, autocomplete and mobile keyboard behavior.

Native number fields use the same caret during numeric entry and stepping, including unfinished decimal values. Native constraints and keyboard controls are unchanged.

Form fields and terminal prompts share the same caret movement when typing, deleting, clicking or navigating with the keyboard. Each edit redirects the current animation without waiting for it to finish. Scrolling and reduced motion place the caret immediately. Verification codes still advance one cell at a time.
