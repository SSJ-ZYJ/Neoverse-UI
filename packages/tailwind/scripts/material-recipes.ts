import {
  defaultMaterial,
  type GlassTier,
  getSurfaceClass,
  type Material,
  materialAttribute,
  materials,
  type SurfaceRole,
} from '@neoverse-ui/tokens';
import postcss from 'postcss';

const explicitScope = (material: Material) => `[${materialAttribute}='${material}']`;
// Start Solid below the backdrop owner, never on it. A valid local scope wins.
const solidContent = `:is(.ui-table > tbody, .ui-solid-content > *):not(${materials.map(explicitScope).join(', ')})`;
const scope = (material: Material) =>
  material === 'solid'
    ? `:is(${explicitScope(material)}, ${solidContent})`
    : explicitScope(material);
const others = (material: Material) =>
  materials
    .filter((value) => value !== material)
    .map(scope)
    .join(', ');
const boundaries = materials.map(scope).join(', ');
const region = (root: string) => `:where(${root}, ${root} *)`;
const glassRegion = region(`:scope:not(${others('glass')})`);
const frostedRegion = region(`:scope${scope('frosted')}`);
const scopeValues = materials
  .map((material) => {
    const selector = material === defaultMaterial ? `:root, ${scope(material)}` : scope(material);
    return `  :where(${selector}) { --neoverse-scope-material: ${material}; }`;
  })
  .join('\n');

/** Portaled surfaces read the nearest valid material from the originating element. */
export const materialScopeCss = `@layer components {\n${scopeValues}\n}`;

const glassTiers: Record<SurfaceRole, GlassTier | null> = {
  control: 'subtle',
  panel: 'elevated',
  group: 'subtle',
  field: null,
  overlay: 'elevated',
  compactOverlay: 'subtle',
  table: null,
};
const roles = Object.entries(glassTiers).map(([role, tier]) => ({
  selector: `.${getSurfaceClass('auto', role as SurfaceRole)}`,
  tier,
}));
const roleSelector = `:is(${roles.map(({ selector }) => selector).join(', ')})`;
const ghostExclusion = ":not(:where(.ui-button--ghost, [data-surface='none']))";
const frostedSelectorFor = (suffix?: string): string => {
  if (suffix === 'control') {
    return `.material-role-control:where(.material-frosted, ${frostedRegion})${ghostExclusion}`;
  }
  if (suffix !== undefined) {
    return `.material-role-${suffix}:where(.material-frosted, ${frostedRegion})`;
  }
  const allRoles = roles
    .map(({ selector }) =>
      selector === '.material-role-control' ? `${selector}${ghostExclusion}` : selector,
    )
    .join(', ');
  return `:is(${allRoles}):where(.material-frosted, ${frostedRegion})`;
};

// A bare selector inside @scope matches descendants, not the scope root.
// Include the root without raising specificity: a direct child can itself be a control.
function includeMaterialRoots(css: string) {
  if (!css.includes('@scope (.material-')) return css;
  const sheet = postcss.parse(css);
  sheet.walkAtRules('scope', (scopeRule) => {
    if (!scopeRule.params.startsWith('(.material-')) return;
    scopeRule.walkRules((rule) => {
      // Nested selectors already follow their parent rule. Keyframes are not selectors.
      for (let parent = rule.parent; parent && parent !== scopeRule; parent = parent.parent) {
        if (parent.type !== 'atrule' || parent.name === 'keyframes') return;
      }
      // Anchor the first compound after its optional type, keeping ancestors inside the scope.
      rule.selectors = rule.selectors.map((selector) =>
        selector.includes(':scope')
          ? selector
          : selector.replace(/^[\w*-]*/, '$&:where(:scope, :scope *)'),
      );
    });
  });
  return sheet.toString();
}

/** Expand authored recipe selectors in both standalone and compiled stylesheets. */
export function materialRecipes(css: string): string {
  return (
    includeMaterialRoots(css)
      .replaceAll(explicitScope('solid'), scope('solid'))
      .replaceAll('@scope (.material-scopes)', `@scope (:root, ${boundaries}) to (${boundaries})`)
      // Descendants inherit a painted ancestor even when the immediate child starts a new scope.
      .replaceAll(
        '@scope (.material-scope-edges)',
        `@scope (:root, ${boundaries}) to (:scope :is(${boundaries}) > *)`,
      )
      .replaceAll(
        '@scope (.material-glass-scope)',
        `@scope (:root:not(${others('glass')}), ${scope('glass')}) to (${others('glass')})`,
      )
      .replaceAll(
        '@scope (.material-solid-scope)',
        `@scope (${scope('solid')}) to (${others('solid')})`,
      )
      .replaceAll(
        '@scope (.material-frosted-scope)',
        `@scope (${scope('frosted')}) to (${others('frosted')})`,
      )
      .replace(
        /\.material-recipe-glass-(subtle|elevated|immersive)/g,
        (_match, tier: GlassTier) => {
          const explicit = `.material-glass-${tier}`;
          const automatic = roles
            .filter((role) => role.tier === tier)
            .map(({ selector }) => selector)
            .join(', ');
          // Reject unrelated elements before walking the ancestor scope.
          return automatic
            ? `:is(${explicit}, :is(${automatic})${glassRegion}:where(:not(.material-frosted)))`
            : explicit;
        },
      )
      .replaceAll('.material-recipe-auto', `${roleSelector}:where(:not(.material-frosted))`)
      .replace(
        /\.material-recipe-frosted(?:-(compact-overlay|control|panel|group|field|overlay|table))?(?![\w-])/g,
        (_match, role?: string) => frostedSelectorFor(role),
      )
  );
}
