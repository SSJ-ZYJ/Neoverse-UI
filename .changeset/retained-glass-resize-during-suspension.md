---
'@neoverse-ui/glass-runtime': patch
---

Keep stationary Aurora Glass edges aligned while `suspend({ exclude })` holds a
route transition. Viewport and retained-surface resizes now repaint only the
retained surfaces, and `resume()` schedules follow-up alignment frames while an
ancestor edge motion is still running.
