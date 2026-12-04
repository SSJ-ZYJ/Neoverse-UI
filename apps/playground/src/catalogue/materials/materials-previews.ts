import { h, type VNode } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import type { Locale } from '../../content/playground-content';

const MaterialFoundationMatrix = lazyComponent(() => import('./MaterialFoundationMatrix.vue'));
const SurfaceModule = lazyComponent(() => import('./SurfaceModule.vue'));

export const materialFoundation = withPreload(
  (locale: Locale): VNode => h(MaterialFoundationMatrix, { locale }),
  MaterialFoundationMatrix,
);

export const surfacePresets = withPreload(
  (locale: Locale): VNode => h(SurfaceModule, { locale }),
  SurfaceModule,
);
