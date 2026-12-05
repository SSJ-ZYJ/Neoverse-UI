# Aurora Glass edge-contract measurements

Status: historical

Retired measurement record, superseded by the current
[Aurora Glass edge reflection](../../../docs/architecture/material-standards.md#aurora-glass-edge-reflection)
contract. The numbers remain the calibration reference for manual optical
acceptance.

Recorded 2026-11-02, repaired 2026-11-03 and 2026-11-04. The pixel-level Glass
suite that produced these values left the browser gate on 2026-11-10.

Repaired without changing the compositing model:

- `glass-directional-light`: the lower-right catch reads weaker than the mint
  upper-left because the 72% cool-excess trim removes its blue lead. Raising the
  light alpha ceiling to 0.39 to force parity thickened the pale cyan rim and was
  rejected on 2026-11-04; the ceiling is back at 0.34. The contract now asserts
  the upper-left catch clearly exceeds the straight middle (`×1.2`) while the
  lower-right indigo catch still exceeds it; measured upper-left/lower-right/
  middle is `61/58/34` at elevated and `61/58/35` at immersive, edge coverage is
  `1.0`, and the interior stays `0`.
- Light pale rim (2026-11-04): the light fragment now mixes 70% toward the
  neutral edge light, the former 1.35 light alpha gain is removed, and large
  surfaces use 0.36 / 0.38 / 0.40 edge opacities. On the light terminal this
  changed the left rim from `208 251 255` (cyan lead `43`) to `217 245 255`
  (cyan lead `28`, matching the `22` of the surface underneath) and the pale
  rim no longer reads as a solid cyan stroke. The 54 affected win32 light
  screenshot baselines were regenerated; dark baselines are unchanged. The
  matching Linux captures were not regenerated: the three Linux Chromium shards
  pass at `8e342b2` (run 41951145986) within the configured 1% pixel-ratio
  tolerance, so this is tolerance-based acceptance, not regenerated pixel parity.
- Table bottom rim (2026-11-04): the light table repeated the local mint inset
  catch on the final row while the shared canvas also painted the perimeter,
  producing a 2-3px green line below the rounded bottom. The catch is now
  limited to the CSS edge path; measured bottom-rim centre changed from
  `201 242 236` (a dark mint seam) to `218 247 245` (a light neutral highlight)
  while the top rim stays at `227 240 253`. Both themes use the renderer-owned
  bottom rim; the explicit CSS fallback and tables inside a native top layer
  keep the local catch. Affected win32 table baselines were regenerated for both
  themes; the Linux captures were not regenerated and pass within the same 1%
  pixel-ratio tolerance at `8e342b2`.
- Uniform chroma field: the corner catch existed, but the former probe sampled a
  fixed 150 ms after inserting the button and raced the renderer's next refresh.
  It was changed to poll until the chroma canvas carried the corner paint.
- Native scrollbar: Chromium's overlay scrollbars stay hidden at rest and do not
  repaint `:active` under synthetic input, so the native pixel contract was not
  observable. The check compared the applied engine pseudos instead (width,
  painted thumb, `padding-box` clip, transparent lane); the custom overlay
  verified hover and drag paint on real DOM pixels.

The four light-model contracts were re-scoped on 2026-11-03:

- Backdrop gain: the light rim is a translucent theme highlight. Over black the
  contract bounds the theme catch (`chroma ≤ 64`, measured ~50) instead of
  forbidding it; near-white keeps a bounded edge (`Δ ≤ 20`, measured 15).
  Hue/saturation retention against the backdrop was retired for light.
- Light multicolor: the additive rim does not amplify the source's dominant
  channel, so the `0.4` lift expectation was retired. The contract keeps the
  live-backdrop change and bounds the theme cast (`hue ≤ 16°`, measured max
  14.03; `saturation ≥ 0.62`, measured min 0.66).
- Playground visibility: the hue-retention ratio compared the theme rim with the
  frosted inner and was retired. The visible-edge brightness floor is 5 (measured
  min 6.11) with coverage `≥ 0.8`.
- Chroma field, sharp source: the check asserted the body-blur transfer instead
  of raw sampling: the rim follows the muted blurred source, stays
  orange-dominant for the raw blue strip, the body carries the strip, and the raw
  pixel exists only outside the rim.

A CSS-only light rim (inset body plate + backdrop brightness) was prototyped and
measured but rejected for the default: the 3px brightness ring reads as a white
border on pale pages. The default keeps the WebGL theme edge.

The choice indicator is not part of this contract: its light field resolves from
the azure accent, so the pale-floor expectation follows the current palette. In
the fixture, React selection steps over the disabled radio instead of clicking
it.
