# @neoverse-ui/tokens

[Chinese](README.zh-CN.md)

Design tokens, CSS variables, and token-name maps for Neoverse UI.

```sh
bun add @neoverse-ui/tokens
```

Use the generated CSS variables with:

```css
@import '@neoverse-ui/tokens/css';
```

TypeScript consumers can import the public token-name maps from `@neoverse-ui/tokens`.

`cssVariables.components` exposes `profileCard` for avatar and card accents, `detailList` for row spacing, grid sizing and inset surfaces, and `distribution` for ring dimensions and category colors. `resolveDistribution(items, variant)` keeps offsets in count units for a ring; bars compare independent counts against the largest value instead of a total.

## Materials

Neoverse-UI provides three equal, independent material families:

- **Solid** (`cssVariables.material.solid`): opaque tonal surfaces, nested panel stepping, grouped controls, filled semantic actions, and status plates using native CSS.
- **Frosted** (`cssVariables.material.frosted`): translucent surfaces with matte diffusion, role-based `backdrop-filter`, nested blur suppression, and opaque theme-owned fallbacks using native CSS only.
- **Aurora Glass** (`cssVariables.material.glass` / `glassMaterial`): optical translucent glass with Light (`glass-subtle`), Standard (`glass-elevated`), and Immersive (`glass-immersive`) tiers.

## Aurora Glass

Aurora Glass is the single shared glass material. Light, Standard, and
Immersive are its tiers, not independent styles.
The stable technical surface identifiers remain `glass-subtle`, `glass-elevated`,
and `glass-immersive`, respectively; `glass-*` does not name another glass style.

Use the shared metadata for consumer-facing labels:

```ts
import { glassMaterial } from '@neoverse-ui/tokens';

glassMaterial.name.en; // Aurora Glass
glassMaterial.name.zh; // Chinese display name
glassMaterial.tiers.subtle; // { en: 'Light', zh: Chinese tier name }
glassMaterial.tiers.elevated; // { en: 'Standard', zh: Chinese tier name }
glassMaterial.tiers.immersive; // { en: 'Immersive', zh: Chinese tier name }
```

`tiers` exports short tier names; combine them with `name` when a full material
label is needed. The `zh` entries hold the localized Chinese names for
consumers that display them in Chinese. CSS classes, variables, and existing
TypeScript APIs retain their technical names. See [material standards](../../docs/architecture/material-standards.md)
for optical values and usage.

For architecture, theme contracts, and contribution guidance, see the [Neoverse-UI repository](https://github.com/SSJ-ZYJ/Neoverse-UI).
