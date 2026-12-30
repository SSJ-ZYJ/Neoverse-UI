import {
  attachLayoutHandoff,
  captureLayoutHandoff,
  prefersReducedMotion,
} from '@neoverse-ui/motion';
import {
  bindElementScrollbars,
  installCssZoomGeometry,
  installFocusModality,
} from '@neoverse-ui/overlay-runtime';
import { createApp } from 'vue';
import App from './app/App.vue';
import { LabBoard, LabWorkspace, LibrarySite } from './app/app-views';
import { frameView } from './app/frame-state';
import { preloadComponent } from './app/lazy-component';
import siteIconUrl from './assets/neoverse-site-icon.png';
import { preloadLabRoute } from './features/catalogue/lab-modules';
import { mountPlaygroundEffects } from './runtime/playground-effects';

installCssZoomGeometry();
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
if (document.documentElement.dataset.playgroundView === 'site') {
  await preloadComponent(LibrarySite);
  createApp(App).mount(root);
} else if (frameView) {
  await Promise.all([
    preloadComponent(LabBoard),
    preloadLabRoute(window.location.hash, { frame: true }),
  ]);
  createApp(App).mount(root);
} else {
  // The static shell stays scrollable while the workspace chunk loads.
  const startupPorts = root.querySelectorAll<HTMLElement>(
    '[data-playground-startup] :is(.playground-shell__workspace, .playground-shell__panel-body, .playground-scroll-strip)',
  );
  const releaseStartupRails = Array.from(startupPorts, (port) =>
    bindElementScrollbars(
      port,
      port.classList.contains('playground-scroll-strip') ? 'horizontal' : 'both',
    ),
  );
  // Warm the deep-linked preview without holding the interactive shell on a slow chunk.
  if (!new URLSearchParams(location.search).has('example')) {
    void preloadLabRoute(window.location.hash).catch(() => undefined);
  }
  await preloadComponent(LabWorkspace);
  const snapshot = captureLayoutHandoff(root);
  const startup = prefersReducedMotion()
    ? null
    : root.querySelector<HTMLElement>('[data-playground-startup]');
  // Vue clears the mount point. Keep the original opaque shell above the live
  // workspace so each fading pixel reveals content, never the document canvas.
  if (startup) {
    startup.inert = true;
    startup.setAttribute('aria-hidden', 'true');
    root.after(startup);
  }
  createApp(App).mount(root);
  attachLayoutHandoff(root, snapshot);

  const finishStartup = () => {
    for (const release of releaseStartupRails) release();
    startup?.remove();
    const { dataset } = document.documentElement;
    delete dataset.startupPersistent;
    delete dataset.startupBackground;
    delete dataset.startupCanvas;
    delete dataset.startupSurface;
    delete dataset.startupFps;
  };
  const exit = startup?.getAnimations()[0];
  if (exit) void exit.finished.then(finishStartup, finishStartup);
  else finishStartup();
}
mountPlaygroundEffects(root);
