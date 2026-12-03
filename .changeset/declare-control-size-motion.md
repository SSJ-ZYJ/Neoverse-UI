---
"@neoverse-ui/react": patch
"@neoverse-ui/vue": patch
---

Let controls declare their own size motion. Every compact control root now emits `data-neoverse-size-motion` and its compact label emits `data-neoverse-size-motion-label`, so an observing app can animate size changes from the shared marker instead of enumerating component class names. This covers Button, IconButton, Action, Badge, StatusIndicator, Avatar, Disclosure, Select, Field, Checkbox, RadioGroup, Switch, Input, Textarea, NumberInput, OTPInput, Combobox, DatePicker, Tabs, SegmentedControl, NavigationItem, ControlSurface and Dock, plus DataTable sort buttons. The Design Lab shell now watches the marker and keeps its Explorer-row exclusions.
