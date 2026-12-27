import { fileURLToPath } from 'node:url';
import { layoutBreakpoints, layoutQueryBreakpointsRem } from '@neoverse-ui/tokens';

const ADAPTER_CLASS_LITERAL =
  /['"]((?:ui-|material-)[a-z0-9_-]+(?:\s+(?:ui-|material-)[a-z0-9_-]+)*)['"]/g;

// These shared DOM hooks mark structure; they have no independent style rules.
const unstyledAdapterHooks: Record<string, true> = {
  'ui-app-shell__content': true,
  'ui-app-shell__footer': true,
  'ui-app-shell__header': true,
  'ui-dialog__body': true,
  'ui-status-indicator__label': true,
};

export async function collectMissingAdapterSelectors(
  flattenedComponentsCss: string,
  contractCss: string,
  baseUrl: URL,
): Promise<string[]> {
  const vueClassesSource = new URL('../../vue/src/components/actions/classes.ts', baseUrl);
  const surfacePresetsSource = new URL('../../tokens/src/materials/surface-presets.ts', baseUrl);
  const reactSourceDirectory = fileURLToPath(new URL('../../react/src/', baseUrl));
  const reactFiles = [
    ...new Bun.Glob('components/**/*.{ts,tsx}').scanSync({ cwd: reactSourceDirectory }),
  ]
    .filter((file) => !file.includes('.test.'))
    .sort();

  const [vueClasses, surfacePresets, ...reactSources] = await Promise.all([
    Bun.file(vueClassesSource).text(),
    Bun.file(surfacePresetsSource).text(),
    ...reactFiles.map((file) => Bun.file(`${reactSourceDirectory}/${file}`).text()),
  ]);

  const adapterClassNames = new Set<string>();
  for (const source of [vueClasses, surfacePresets, ...reactSources]) {
    for (const match of source.matchAll(ADAPTER_CLASS_LITERAL)) {
      for (const className of match[1]?.split(/\s+/) ?? []) {
        adapterClassNames.add(className);
      }
    }
  }

  const adapterCssClassNames = new Set(
    [...`${flattenedComponentsCss}\n${contractCss}`.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map(
      (match) => match[1],
    ),
  );

  return [...adapterClassNames]
    .filter(
      (className) =>
        !Object.hasOwn(unstyledAdapterHooks, className) && !adapterCssClassNames.has(className),
    )
    .sort();
}

function checkLayout(file: string, css: string, issues: string[]) {
  const shell = file === 'layout/app-shell.css';
  const steps = shell
    ? (['lg', 'xl'] as const)
    : (Object.keys(layoutBreakpoints) as (keyof typeof layoutBreakpoints)[]);
  for (const [name, pattern, thresholds] of [
    [
      'viewport',
      /@media\s*\(\s*min-width:\s*([\d.]+)rem\s*\)/g,
      steps.map((step) => layoutBreakpoints[step] / 16),
    ],
    [
      'container',
      /@container\s+nv-layout\s*\(\s*min-inline-size:\s*([\d.]+)rem\s*\)/g,
      steps.map((step) => layoutQueryBreakpointsRem[step]),
    ],
  ] as const) {
    const actual = Array.from(css.matchAll(pattern), (match) => Number(match[1]));
    if (actual.length !== thresholds.length || actual.some((value, i) => value !== thresholds[i])) {
      issues.push(
        `${file}: expected ${name} thresholds ${thresholds.join(', ')}rem, got ${actual.join(', ')}rem`,
      );
    }
  }
  if (shell) return;
  for (const step of ['base', ...steps]) {
    for (const role of ['tracks', 'gap', 'direction']) {
      const property = `--nv-layout-${role}-${step}`;
      if (!css.includes(property)) issues.push(`${file}: missing ${property}`);
    }
  }
}

const semanticRecipes = [
  'controls/button.css',
  'controls/action.css',
  'controls/control-feedback.css',
  'controls/hover-link.css',
  'controls/segmented-control.css',
  'navigation/navigation-item.css',
  'surfaces/control-surface.css',
  'surfaces/dock.css',
  'forms/field.css',
  'forms/text-input.css',
  'forms/select.css',
  'forms/choice.css',
  'surfaces/surface.css',
  'overlays/tooltip.css',
  'display/disclosure.css',
  'display/table.css',
  'prose/prose.css',
  'prose/links.css',
  'prose/callout.css',
  'prose/code-block.css',
  'prose/divider.css',
  'feedback/badge.css',
  'feedback/notice.css',
  'feedback/status-indicator.css',
  'feedback/skeleton.css',
];

function checkComponentRecipes(sources: Map<string, string>) {
  const issues: string[] = [];
  function recipe(file: string) {
    const css = sources.get(file);
    if (css === undefined) issues.push(`Missing component recipe: ${file}`);
    return css ?? '';
  }
  for (const file of ['layout/layout.css', 'layout/app-shell.css']) {
    checkLayout(file, recipe(file), issues);
  }
  for (const file of semanticRecipes) {
    const literal = recipe(file).match(/\b(?:color-mix\(|\d+(?:\.\d+)?ms\b)/);
    if (literal) issues.push(`${file}: replace ${literal[0]} with a shared token`);
  }
  const toast = recipe('overlays/toast.css');
  if (
    !/background-color:\s*var\(\s*--neoverse-quiet-control-feedback\s*\)/.test(toast) ||
    toast.includes('.ui-toast__dismiss:hover') ||
    !/\.ui-toast__dismiss\b/.test(recipe('controls/control-feedback.css'))
  ) {
    issues.push('Toast dismiss must use shared quiet control feedback');
  }
  const surface = recipe('surfaces/control-surface.css');
  const large = surface.match(/\.ui-control-surface--scale-lg\s*\{[^}]*\}/)?.[0];
  if (
    !large?.includes('var(--neoverse-font-size-xs)') ||
    !large.includes('var(--neoverse-icon-size-sm)')
  ) {
    issues.push('ControlSurface lg must scale both typography and icons');
  }
  if (
    surface.includes('.ui-control-surface:has(') ||
    !/\.ui-dock:has\([^)]+\)\s*\{[^}]*--neoverse-control-surface-padding-inline:\s*var\(\s*--neoverse-control-surface-navigation-edge-inset\s*\)/.test(
      surface,
    )
  ) {
    issues.push('Only Dock navigation should apply the navigation edge inset');
  }
  return issues;
}

export async function collectComponentCssIssues(componentSourceDirectory: string) {
  const componentSourceFiles = [
    ...new Bun.Glob('**/*.css').scanSync({ cwd: componentSourceDirectory }),
  ];
  const componentSources = await Promise.all(
    componentSourceFiles.map(async (file) => ({
      file: file.replaceAll('\\', '/'),
      css: (await Bun.file(`${componentSourceDirectory}/${file}`).text()).replace(
        /\/\*[\s\S]*?\*\//g,
        '',
      ),
    })),
  );

  const malformedComponentSelectors = componentSources.flatMap(({ file, css: sourceCss }) => {
    const classNames = [...sourceCss.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map(
      (match) => match[1] ?? '',
    );
    return classNames
      .filter((className) => {
        const modifiers = className.split('--');
        const elements = className.split('__');
        const repeatedModifier =
          modifiers.length >= 3 && modifiers.at(-1) !== '' && modifiers.at(-1) === modifiers.at(-2);
        const repeatedElement =
          elements.length >= 3 && elements.at(-1) !== '' && elements.at(-1) === elements.at(-2);
        return repeatedModifier || repeatedElement;
      })
      .map((className) => `${file}:.${className}`);
  });

  const hardcodedGeometryLiterals = componentSources.flatMap(({ file, css: sourceCss }) => {
    // At-rule preludes cannot use custom properties; checkLayout verifies the thresholds.
    const withoutPreludes = sourceCss.replace(/@(media|container|supports)[^{]*/g, '@$1 ');
    return [...withoutPreludes.matchAll(/\b\d+(?:\.\d+)?(?:rem|px)\b/g)].map(
      (match) => `${file}:${match[0]}`,
    );
  });

  const recipeIssues = checkComponentRecipes(
    new Map(componentSources.map(({ file, css }) => [file, css])),
  );
  return { malformedComponentSelectors, hardcodedGeometryLiterals, recipeIssues };
}
