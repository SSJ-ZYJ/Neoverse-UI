---
'@neoverse-ui/overlay-runtime': patch
'@neoverse-ui/vue': patch
'@neoverse-ui/react': patch
---

Keep the document scrollbar thumb in sync with asynchronous scrolling using the browser's ScrollTimeline. Firefox without timeline support keeps its native document scrollbar. No browser check is needed in Vue or React applications.
