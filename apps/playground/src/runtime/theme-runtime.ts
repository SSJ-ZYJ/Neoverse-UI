import {
  animateAppearanceChange,
  type PageTransitionOrigin,
  stopAppearanceTransition,
  viewTransitionAttribute,
} from '@neoverse-ui/motion';
import { readPreferences, writePreferences } from './playground-preferences';
import type { FrameTheme, ThemeMode } from './playground-types';

/* Framework-neutral theme engine for the Playground. The Vue shell and the
   React runtime fixture resolve, persist, apply, and observe the theme through
   this module only, so `data-theme` stays the single selection contract on both
   surfaces. `theme-state.ts` is the Vue binding of this engine. */

export const themeModes: readonly ThemeMode[] = ['system', 'light', 'dark'];
const frameThemeModes = themeModes.filter((mode): mode is FrameTheme => mode !== 'system');
export const defaultThemeMode: ThemeMode = 'system';

const themeQueryParameter = 'theme';
const systemThemeQuery = '(prefers-color-scheme: dark)';

let pendingTheme: { mode: ThemeMode } | undefined;

const themeChangeListeners = new Set<() => void>();

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && themeModes.includes(value as ThemeMode);
}

export function isFrameTheme(value: unknown): value is FrameTheme {
  return typeof value === 'string' && frameThemeModes.includes(value as FrameTheme);
}

function notifyThemeChange(): void {
  for (const listener of themeChangeListeners) {
    listener();
  }
}

export function subscribeThemeChange(listener: () => void): () => void {
  themeChangeListeners.add(listener);

  return () => {
    themeChangeListeners.delete(listener);
  };
}

function readSystemTheme(): FrameTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }

  return window.matchMedia(systemThemeQuery).matches ? 'dark' : 'light';
}

function readDocumentThemeMode(): ThemeMode {
  if (typeof document === 'undefined') {
    return defaultThemeMode;
  }

  const explicitMode = document.documentElement.dataset.theme;
  return isThemeMode(explicitMode) ? explicitMode : defaultThemeMode;
}

export function resolveDocumentTheme(): FrameTheme {
  const mode = readDocumentThemeMode();
  return mode === 'system' ? readSystemTheme() : mode;
}

/** Resolve the most recently selected palette, including one still reversing. */
export function resolveRequestedTheme(): FrameTheme {
  const mode = pendingTheme?.mode ?? readDocumentThemeMode();
  return mode === 'system' ? readSystemTheme() : mode;
}

export function readThemeModeFromSearch(search: string): ThemeMode | undefined {
  const value = new URLSearchParams(search).get(themeQueryParameter);
  return isThemeMode(value) ? value : undefined;
}

/** Whether the current document replaces itself through a browser reload. */
export function isReloadNavigation(): boolean {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return false;
  }

  const navigation = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined;
  return navigation?.type === 'reload';
}

/** Match the pre-paint theme selection to the mounted application's policy. */
export function selectInitialThemeMode(
  query: ThemeMode | undefined,
  stored: unknown,
  reloading: boolean,
  modes = themeModes,
  fallback = defaultThemeMode,
): ThemeMode {
  const preference = modes.find((mode) => mode === stored);
  // A fresh link is a fixed preview; a reload keeps the last interactive choice.
  return reloading ? (preference ?? query ?? fallback) : (query ?? preference ?? fallback);
}

export function resolveInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') {
    return defaultThemeMode;
  }

  return selectInitialThemeMode(
    readThemeModeFromSearch(window.location.search),
    readPreferences().theme,
    isReloadNavigation(),
  );
}

export function persistThemeMode(value: ThemeMode): void {
  writePreferences({ theme: value });
}

function applyDocumentThemeMode(root: HTMLElement, value: ThemeMode): void {
  if (value === 'system') {
    root.removeAttribute('data-theme');
  } else if (root.dataset.theme !== value) {
    root.dataset.theme = value;
  }

  notifyThemeChange();
}

/** The Lab only names page preset regions and inline transition targets. */
export function hasNamedTransitionTargets(): boolean {
  return (
    document.documentElement.hasAttribute(viewTransitionAttribute) ||
    document.querySelector('[style*="view-transition-name" i]') !== null
  );
}

export function applyThemeMode(
  value: ThemeMode,
  animate = true,
  origin?: PageTransitionOrigin,
  fade = false,
): void {
  const root = document.documentElement;
  const apply = () => applyDocumentThemeMode(root, value);
  if (!animate) {
    stopAppearanceTransition(document);
    pendingTheme = undefined;
    apply();
    return;
  }

  const request = { mode: value };
  pendingTheme = request;
  void animateAppearanceChange(apply, {
    kind: origin && !fade ? 'theme-reveal' : 'theme-fade',
    origin,
    hasNamedElements: hasNamedTransitionTargets(),
    theme: {
      current: resolveDocumentTheme,
      next: value === 'system' ? readSystemTheme() : value,
    },
  }).finally(() => {
    if (pendingTheme === request) pendingTheme = undefined;
  });
}

export function observeSystemTheme(): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }

  const query = window.matchMedia(systemThemeQuery);
  const root = document.documentElement;
  // The new palette is already computed by the time a change listener runs.
  root.setAttribute('data-neoverse-system-theme-motion', '');
  const handleChange = (): void => {
    if (pendingTheme?.mode === 'system') stopAppearanceTransition(document);
    if (root.hasAttribute('data-theme')) {
      return;
    }

    notifyThemeChange();
  };

  query.addEventListener('change', handleChange);
  return () => {
    query.removeEventListener('change', handleChange);
    root.removeAttribute('data-neoverse-system-theme-motion');
  };
}
