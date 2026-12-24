import type { UserConfig } from 'vite';

/** Carry Nuxt's legacy CSS sourcemap setting into Vite 8.4 without overriding dev options */
export function neoverseUi() {
  return {
    name: 'neoverse-ui:dev-sourcemap',
    config(config: UserConfig) {
      const css = config.css;
      if (css?.devSourcemap === undefined) return;
      const enabled = css.devSourcemap;
      delete css.devSourcemap;
      config.dev ??= {};
      if (typeof config.dev.sourcemap === 'boolean') return;
      config.dev.sourcemap ??= {};
      config.dev.sourcemap.css ??= enabled;
    },
  };
}
