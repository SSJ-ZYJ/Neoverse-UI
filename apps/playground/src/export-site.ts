import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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
try {
  await cp(assets, join(staging, 'assets'), { recursive: true });
  await cp(styles, join(staging, 'styles.css'));
  const scopedStylesheet = Bun.file(join(assets, 'playground.css'));
  await writeFile(
    join(staging, 'scoped.css'),
    (await scopedStylesheet.exists()) ? await scopedStylesheet.text() : '',
  );
  await mkdir(join(staging, 'frame'));
  await mkdir(join(staging, 'playground'));
  for (const [route, filename] of routes) {
    const document = resolvePlaygroundDocument(
      new URL(route, 'https://playground.invalid'),
      undefined,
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
