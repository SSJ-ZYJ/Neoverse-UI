import { expect, test } from 'bun:test';
import {
  copyFile,
  link,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  );

const uiRoot = resolve(import.meta.dir, '../..');
const source = join(uiRoot, 'packages', 'tokens');
const run = (consumer: string) =>
  Bun.spawn(
    [
      process.execPath,
      join(import.meta.dir, 'sync-consumer.ts'),
      '--consumer',
      consumer,
      '--skip-build',
    ],
    { stdout: 'pipe', stderr: 'pipe' },
  );

test('syncs stale and nested file: copies, respects root overrides, and tolerates hard links', async () => {
  // Hard links must live on the same volume as the UI checkout on Windows.
  const consumer = await mkdtemp(join(uiRoot, 'node_modules', '.sync-consumer-'));
  try {
    const installed = join(consumer, 'node_modules', '@neoverse-ui', 'tokens');
    const nested = join(installed, 'node_modules', '@neoverse-ui', 'tokens');
    await mkdir(join(installed, 'dist'), { recursive: true });
    await mkdir(join(nested, 'dist'), { recursive: true });
    await mkdir(join(consumer, 'apps', 'web'), { recursive: true });
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({ overrides: { '@neoverse-ui/tokens': `file:${source}` } }),
    );
    await writeFile(
      join(consumer, 'apps', 'web', 'package.json'),
      JSON.stringify({ dependencies: { '@neoverse-ui/tokens': 'file:./obsolete-checkout' } }),
    );
    for (const target of [installed, nested]) {
      await copyFile(join(source, 'package.json'), join(target, 'package.json'));
      await writeFile(join(target, 'dist', 'tokens.css'), 'stale CSS');
    }
    await link(join(source, 'dist', 'index.js'), join(installed, 'dist', 'index.js'));
    const before = await readFile(join(source, 'dist', 'index.js'), 'utf8');
    const child = run(consumer);
    const error = await new Response(child.stderr).text();
    expect(await child.exited, error).toBe(0);
    for (const target of [installed, nested]) {
      expect(await readFile(join(target, 'dist', 'tokens.css'), 'utf8')).toBe(
        await readFile(join(source, 'dist', 'tokens.css'), 'utf8'),
      );
    }
    expect(await readFile(join(source, 'dist', 'index.js'), 'utf8')).toBe(before);
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('does not synchronize registry dependencies', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'neoverse-ui-consumer-'));
  try {
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({ dependencies: { '@neoverse-ui/tokens': '^0.2.0' } }),
    );
    const child = run(consumer);
    const error = await new Response(child.stderr).text();
    expect(await child.exited).not.toBe(0);
    expect(error).toContain('No local Neoverse-UI file: dependencies found');
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('syncs standalone Giscus theme CSS through the shared consumer entrypoint', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'neoverse-ui-giscus-'));
  const giscusSource = join(uiRoot, 'packages', 'giscus-theme');
  const installed = join(consumer, 'node_modules', '@neoverse-ui', 'giscus-theme');
  try {
    await mkdir(join(installed, 'dist'), { recursive: true });
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({
        dependencies: { '@neoverse-ui/giscus-theme': `file:${giscusSource}` },
      }),
    );
    await copyFile(join(giscusSource, 'package.json'), join(installed, 'package.json'));
    for (const name of ['giscus-light.css', 'giscus-dark.css']) {
      await writeFile(join(installed, 'dist', name), 'stale theme');
    }
    const child = run(consumer);
    const error = await new Response(child.stderr).text();
    expect(await child.exited, error).toBe(0);
    for (const name of ['giscus-light.css', 'giscus-dark.css']) {
      expect(await readFile(join(installed, 'dist', name), 'utf8')).toBe(
        await readFile(join(giscusSource, 'dist', name), 'utf8'),
      );
    }
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('refuses an installed package link outside the consumer', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'neoverse-ui-consumer-'));
  const external = await mkdtemp(join(tmpdir(), 'neoverse-ui-external-'));
  try {
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({ dependencies: { '@neoverse-ui/tokens': `file:${source}` } }),
    );
    await mkdir(join(consumer, 'node_modules', '@neoverse-ui'), { recursive: true });
    await symlink(external, join(consumer, 'node_modules', '@neoverse-ui', 'tokens'), 'junction');
    const child = run(consumer);
    const error = await new Response(child.stderr).text();
    expect(await child.exited).not.toBe(0);
    expect(error).toContain('Installed package is outside consumer node_modules');
  } finally {
    await rm(consumer, { recursive: true, force: true });
    await rm(external, { recursive: true, force: true });
  }
});

test('clears stale Nuxt and Vite @neoverse-ui prebundle caches while keeping warm and unrelated caches', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'neoverse-ui-vite-cache-'));
  const installed = join(consumer, 'node_modules', '@neoverse-ui', 'tokens');
  const clientDeps = join(consumer, 'node_modules', '.cache', 'vite', 'client', 'deps');
  const webDeps = join(consumer, 'apps', 'web', 'node_modules', '.vite', 'deps');
  const otherDeps = join(consumer, 'node_modules', '.cache', 'vite', 'other', 'deps');
  try {
    await mkdir(join(installed, 'dist'), { recursive: true });
    await mkdir(join(consumer, 'apps', 'web'), { recursive: true });
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({ dependencies: { '@neoverse-ui/tokens': `file:${source}` } }),
    );
    await writeFile(join(consumer, 'apps', 'web', 'package.json'), JSON.stringify({ name: 'web' }));
    await copyFile(join(source, 'package.json'), join(installed, 'package.json'));
    await writeFile(join(installed, 'dist', 'tokens.css'), 'stale CSS');

    await mkdir(clientDeps, { recursive: true });
    await writeFile(
      join(clientDeps, '_metadata.json'),
      JSON.stringify({ optimized: { '@neoverse-ui/vue': {} } }),
    );
    await writeFile(join(clientDeps, '@neoverse-ui_vue.js'), '// stale prebundle');

    await mkdir(webDeps, { recursive: true });
    await writeFile(
      join(webDeps, '_metadata.json'),
      JSON.stringify({ optimized: { '@neoverse-ui/tokens': {} } }),
    );
    const past = new Date(Date.now() - 60_000);
    await utimes(join(webDeps, '_metadata.json'), past, past);

    await mkdir(otherDeps, { recursive: true });
    await writeFile(join(otherDeps, '_metadata.json'), JSON.stringify({ optimized: { vue: {} } }));

    const firstRun = run(consumer);
    const firstError = await new Response(firstRun.stderr).text();
    expect(await firstRun.exited, firstError).toBe(0);
    expect(await exists(clientDeps)).toBe(false);
    expect(await exists(webDeps)).toBe(false);
    expect(await exists(otherDeps)).toBe(true);

    // Without file changes, only caches older than the synced artifacts should be cleared.
    const artifactMtimeMs = (await stat(join(installed, 'dist', 'tokens.css'))).mtimeMs;
    const staleDate = new Date(artifactMtimeMs - 60_000);
    await mkdir(webDeps, { recursive: true });
    await writeFile(
      join(webDeps, '_metadata.json'),
      JSON.stringify({ optimized: { '@neoverse-ui/tokens': {} } }),
    );
    await utimes(join(webDeps, '_metadata.json'), staleDate, staleDate);

    await mkdir(clientDeps, { recursive: true });
    await writeFile(
      join(clientDeps, '_metadata.json'),
      JSON.stringify({ optimized: { '@neoverse-ui/vue': {} } }),
    );
    await writeFile(join(clientDeps, '@neoverse-ui_vue.js'), '// warm prebundle');
    const future = new Date(Math.max(Date.now(), artifactMtimeMs) + 60_000);
    await utimes(join(clientDeps, '_metadata.json'), future, future);
    await utimes(join(clientDeps, '@neoverse-ui_vue.js'), future, future);

    const secondRun = run(consumer);
    const secondError = await new Response(secondRun.stderr).text();
    expect(await secondRun.exited, secondError).toBe(0);
    expect(await exists(webDeps)).toBe(false);
    expect(await exists(clientDeps)).toBe(true);
    expect(await exists(otherDeps)).toBe(true);
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('refuses to clear a Vite cache symlink escaping the consumer', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'neoverse-ui-vite-link-consumer-'));
  const external = await mkdtemp(join(tmpdir(), 'neoverse-ui-vite-link-external-'));
  const installed = join(consumer, 'node_modules', '@neoverse-ui', 'tokens');
  const viteClientDir = join(consumer, 'node_modules', '.cache', 'vite', 'client');
  try {
    await mkdir(join(installed, 'dist'), { recursive: true });
    await mkdir(viteClientDir, { recursive: true });
    await writeFile(
      join(consumer, 'package.json'),
      JSON.stringify({ dependencies: { '@neoverse-ui/tokens': `file:${source}` } }),
    );
    await copyFile(join(source, 'package.json'), join(installed, 'package.json'));
    await writeFile(
      join(external, '_metadata.json'),
      JSON.stringify({ optimized: { '@neoverse-ui/vue': {} } }),
    );
    await symlink(external, join(viteClientDir, 'deps'), 'junction');

    const child = run(consumer);
    const error = await new Response(child.stderr).text();
    expect(await child.exited).not.toBe(0);
    expect(error).toContain('Vite deps cache is outside consumer node_modules');
    expect(await exists(join(external, '_metadata.json'))).toBe(true);
  } finally {
    await rm(consumer, { recursive: true, force: true });
    await rm(external, { recursive: true, force: true });
  }
});
