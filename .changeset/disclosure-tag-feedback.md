---
'@neoverse-ui/tokens': patch
'@neoverse-ui/tailwind': patch
---

Keep Disclosure's chevron color stable through press and let the open indicator color win over hover, removing the transient accent press color without adding a press shadow. Tag variants now keep neutral secondary ink and move the semantic info, success, warning and danger hues to the 1px outer frame through `--neoverse-tag-*-border`; the quiet status fill remains. Selecting a semantic tag deepens that same frame instead of replacing it with the accent; the neutral variant keeps the accent selection ring.