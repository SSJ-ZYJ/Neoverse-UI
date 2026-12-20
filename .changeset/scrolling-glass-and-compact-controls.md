---
"@neoverse-ui/tailwind": patch
"@neoverse-ui/glass-runtime": patch
---

Keep Glass edges attached to scrolling content. Set `data-neoverse-glass-edge-pass="css"` on a container to keep its nested surfaces on CSS edges while other sections continue to use the renderer. Update Tailwind and Glass Runtime together for this behavior.

Table rows now highlight immediately without starting a transition on each cell, and compact row actions keep their labels on one line. Narrow text segments share space, grouped selections reuse the tray blur, and sidebar avatars have room for their shadows. Dialogs leave space for focus rings inside the scroll area and pause backdrop sampling on the dimmed page in light Glass mode.
