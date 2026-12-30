import type { PageTransitionOrigin } from '@neoverse-ui/motion';
import { isMaterial } from '@neoverse-ui/tokens';
import { onBeforeUnmount, onMounted, provide, ref } from 'vue';
import { isLocale, resolveWorkspaceLocale } from '../content/locale';
import {
  applyMaterialMode,
  persistMaterialMode,
  resolveInitialMaterialMode,
} from './material-runtime';
import { appearanceControls, applyPlaygroundLocale } from './playground-appearance';
import { readPreferences, writePreferences } from './playground-preferences';
import {
  applyThemeMode,
  isThemeMode,
  observeSystemTheme,
  persistThemeMode,
  resolveInitialThemeMode,
} from './theme-runtime';

/** Keep site, embedded specimens and the standalone workspace on one appearance policy. */
export function createAppearance(preferences = readPreferences()) {
  const parameters = new URLSearchParams(window.location.search);
  const fadeTheme = parameters.get('theme-motion') === 'fade';
  const locale = ref(
    resolveWorkspaceLocale(parameters.get('lang'), preferences.locale, navigator.language),
  );
  const requestedLocale = ref(locale.value);
  const theme = ref(resolveInitialThemeMode());
  const material = ref(resolveInitialMaterialMode());
  applyThemeMode(theme.value, false);
  applyMaterialMode(material.value, false);
  document.documentElement.lang = locale.value === 'zh' ? 'zh-CN' : 'en';

  function setTheme(value: string, origin?: PageTransitionOrigin): void {
    if (!isThemeMode(value)) return;
    theme.value = value;
    applyThemeMode(value, true, origin, fadeTheme);
    persistThemeMode(value);
  }

  function setMaterial(value: string): void {
    if (!isMaterial(value) || value === material.value) return;
    material.value = value;
    applyMaterialMode(value, true);
    persistMaterialMode(value);
  }

  function setLocale(value: string): void {
    if (!isLocale(value) || value === requestedLocale.value) return;
    requestedLocale.value = value;
    writePreferences({ locale: value });
    const url = new URL(window.location.href);
    url.searchParams.set('lang', value);
    window.history.replaceState(null, '', url);
    applyPlaygroundLocale(locale, value);
  }

  provide(appearanceControls, { setTheme, setLocale });
  let stop: (() => void) | undefined;
  onMounted(() => {
    stop = observeSystemTheme();
  });
  onBeforeUnmount(() => stop?.());
  return { theme, material, locale, requestedLocale, setTheme, setMaterial, setLocale };
}
