import { captureLayoutHandoff, reconcileLayoutHandoff } from '@neoverse-ui/motion';
import { installFocusModality } from '@neoverse-ui/overlay-runtime';
import { createApp } from 'vue';
import App from './app/App.vue';
import { LabBoard, LabWorkspace } from './app/app-views';
import { frameView } from './app/frame-state';
import { preloadComponent } from './app/lazy-component';
import siteIconUrl from './assets/neoverse-site-icon.png';
import { preloadLabRoute } from './features/catalogue/lab-modules';
import { mountPlaygroundEffects } from './runtime/playground-effects';

installFocusModality(document);

const favicon =
  document.querySelector<HTMLLinkElement>('link[rel~="icon"]') ?? document.createElement('link');
favicon.rel = 'icon';
favicon.type = 'image/png';
favicon.href = siteIconUrl;
if (!favicon.isConnected) {
  document.head.append(favicon);
}

const root = document.getElementById('app');
if (root === null) throw new Error('Playground root is missing.');
if (frameView) {
  await Promise.all([
    preloadComponent(LabBoard),
    preloadLabRoute(window.location.hash, { frame: true }),
  ]);
} else {
  // Warm the deep-linked preview without holding the interactive shell on a slow chunk.
  void preloadLabRoute(window.location.hash).catch(() => undefined);
  await preloadComponent(LabWorkspace);
}
const startupSnapshot = frameView ? undefined : captureLayoutHandoff(root);
createApp(App).mount(root);
delete document.documentElement.dataset.startupPersistent;
delete document.documentElement.dataset.startupBackground;
delete document.documentElement.dataset.startupCanvas;
delete document.documentElement.dataset.startupDocsWidth;
delete document.documentElement.dataset.startupStage;
delete document.documentElement.dataset.startupFps;
if (startupSnapshot) reconcileLayoutHandoff(root, startupSnapshot);
mountPlaygroundEffects(root);
