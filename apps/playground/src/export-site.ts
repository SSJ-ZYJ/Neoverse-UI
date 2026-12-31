import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePlaygroundDocument } from './app/playground-document';

const app = fileURLToPath(new URL('../', import.meta.url));
const output = join(app, 'dist-site');
const styles = fileURLToPath(
  new URL('../../../packages/tailwind/dist/playground.css', import.meta.url),
);
const assets = join(app, 'dist', 'assets');
const routes = [
  ['/', 'index.html'],
  ['/playground', 'playground/index.html'],
  ['/frame?theme=light', 'frame/index.html'],
] as const;

const staging = await mkdtemp(join(app, '.site-build-'));
const siteAssets = join(staging, 'assets');

// Only rename HTML dependencies in staging. Vite owns every internal import and preload URL.
async function fingerprintEntry(name: string) {
  const path = join(siteAssets, name);
  const hash = createHash('sha256')
    .update(await readFile(path))
    .digest('hex')
    .slice(0, 16);
  const extension = extname(name);
  const filename = `${basename(name, extension)}-${hash}${extension}`;
  await rename(path, join(siteAssets, filename));
  return `/assets/${filename}`;
}

try {
  await cp(assets, siteAssets, { recursive: true });
  await cp(styles, join(siteAssets, 'styles.css'));
  const documentAssets = {
    stylesheet: await fingerprintEntry('styles.css'),
    workspaceStylesheet: await fingerprintEntry('workspace.css'),
    ...((await Bun.file(join(siteAssets, 'playground.css')).exists())
      ? { scopedStylesheet: await fingerprintEntry('playground.css') }
      : {}),
    playground: await fingerprintEntry('playground.js'),
    'react-fixture': await fingerprintEntry('react-fixture.js'),
  };
  await mkdir(join(staging, 'frame'));
  await mkdir(join(staging, 'playground'));
  for (const [route, filename] of routes) {
    const document = resolvePlaygroundDocument(
      new URL(route, 'https://playground.invalid'),
      documentAssets,
      { staticSite: true },
    );
    if (!document || 'error' in document)
      throw new Error(`Cannot export the Playground route ${route}`);
    await writeFile(join(staging, filename), document.html);
  }
  // Replace only the dedicated generated directory, after every file is ready.
  await rm(output, { force: true, recursive: true });
  await cp(staging, output, { recursive: true });
  console.log('Playground site exported to apps/playground/dist-site');
} finally {
  await rm(staging, { force: true, recursive: true });
}
