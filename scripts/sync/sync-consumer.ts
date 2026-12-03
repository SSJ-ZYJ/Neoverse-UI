import { copyFile, lstat, mkdir, readdir, realpath, rm, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';

// One local-development entrypoint for every consumer. file: packages are
// physical copies under Bun, so rebuilding the UI repository alone is insufficient.
const uiRoot = resolve(import.meta.dir, '../..');
const isDepsDirName = (name: string): boolean => name === 'deps' || name.startsWith('deps_');

async function statLink(targetPath: string) {
  return lstat(targetPath).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
}

async function assertInsideConsumerNodeModules(
  targetPath: string,
  consumerRoot: string,
  label: string,
): Promise<string> {
  const resolved = await realpath(targetPath);
  const difference = relative(consumerRoot, resolved);
  if (
    !difference ||
    difference.startsWith('..') ||
    isAbsolute(difference) ||
    !difference.split(/[\\/]/).includes('node_modules')
  ) {
    throw new Error(`${label} is outside consumer node_modules: ${resolved}`);
  }
  return resolved;
}

async function collectDepsChildren(parentDir: string): Promise<string[]> {
  const entries = await readdir(parentDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const dirs: string[] = [];
  for (const name of entries) {
    if (!isDepsDirName(name)) continue;
    const candidate = join(parentDir, name);
    const info = await statLink(candidate);
    if (info && (info.isDirectory() || info.isSymbolicLink())) dirs.push(candidate);
  }
  return dirs;
}

async function collectViteDepsDirs(workspaceRoot: string, consumerRoot: string): Promise<string[]> {
  const dirs: string[] = [];
  const cacheRoots = [
    { path: join(workspaceRoot, 'node_modules', '.vite'), nested: false },
    { path: join(workspaceRoot, 'node_modules', '.cache', 'vite'), nested: true },
  ];
  for (const root of cacheRoots) {
    const rootInfo = await statLink(root.path);
    if (!rootInfo) continue;
    if (rootInfo.isSymbolicLink()) {
      await assertInsideConsumerNodeModules(root.path, consumerRoot, 'Vite deps cache');
      continue;
    }
    if (!rootInfo.isDirectory()) continue;
    dirs.push(...(await collectDepsChildren(root.path)));
    if (!root.nested) continue;
    for (const entry of await readdir(root.path)) {
      if (isDepsDirName(entry)) continue;
      const envDir = join(root.path, entry);
      const envInfo = await statLink(envDir);
      if (!envInfo) continue;
      if (envInfo.isSymbolicLink()) {
        await assertInsideConsumerNodeModules(envDir, consumerRoot, 'Vite deps cache');
        continue;
      }
      if (envInfo.isDirectory()) dirs.push(...(await collectDepsChildren(envDir)));
    }
  }
  return dirs;
}

async function inspectViteDepsCache(depsDir: string) {
  const entries = await readdir(depsDir);
  const neoverseFiles = entries.filter((name) => name.startsWith('@neoverse-ui_'));
  let containsNeoverseUi = neoverseFiles.length > 0;
  let metadataCorrupt = false;
  let cacheMtimeMs = 0;

  if (entries.includes('_metadata.json')) {
    const metadataPath = join(depsDir, '_metadata.json');
    cacheMtimeMs = (await stat(metadataPath)).mtimeMs;
    try {
      const metadata = (await Bun.file(metadataPath).json()) as {
        optimized?: Record<string, unknown>;
      };
      if (Object.keys(metadata.optimized ?? {}).some((key) => key.startsWith('@neoverse-ui/'))) {
        containsNeoverseUi = true;
      }
    } catch {
      metadataCorrupt = true;
    }
  } else if (neoverseFiles.length > 0) {
    const mtimes = await Promise.all(
      neoverseFiles.map(async (name) => (await stat(join(depsDir, name))).mtimeMs),
    );
    cacheMtimeMs = Math.min(...mtimes);
  }

  return { containsNeoverseUi, metadataCorrupt, cacheMtimeMs };
}

// Vite prebundles `node_modules` into `.vite` or `.cache/vite` keyed mostly by lockfile
// hashes. Copying updated `file:` dist artifacts does not invalidate those prebundles,
// so clear any stale `@neoverse-ui` prebundle directory after syncing.
async function invalidateStaleViteCaches(
  roots: string[],
  consumerRoot: string,
  updatedAny: boolean,
  latestArtifactMtimeMs: number,
): Promise<void> {
  const candidates = new Set<string>();
  for (const root of roots) {
    for (const depsDir of await collectViteDepsDirs(root, consumerRoot)) {
      candidates.add(depsDir);
    }
  }
  for (const depsDir of candidates) {
    const linkInfo = await statLink(depsDir);
    if (!linkInfo) continue;
    await assertInsideConsumerNodeModules(depsDir, consumerRoot, 'Vite deps cache');
    if (linkInfo.isSymbolicLink()) {
      throw new Error(`Refusing to clear linked Vite cache directory: ${depsDir}`);
    }
    const status = await inspectViteDepsCache(depsDir);
    if (!status.containsNeoverseUi) continue;
    if (updatedAny || status.metadataCorrupt || status.cacheMtimeMs < latestArtifactMtimeMs) {
      await rm(depsDir, { recursive: true, force: true });
      console.log(`[ui:sync] cleared stale Vite deps cache: ${depsDir}`);
    }
  }
}
const consumerIndex = process.argv.indexOf('--consumer');
const consumerArgument = process.argv[consumerIndex + 1];
if (consumerIndex < 0 || !consumerArgument) {
  throw new Error(
    'Usage: bun scripts/sync/sync-consumer.ts --consumer <repository> [--skip-build]',
  );
}
const consumerRoot = await realpath(resolve(consumerArgument));
const packageOrder = [
  'tokens',
  'motion',
  'overlay-runtime',
  'giscus-theme',
  'glass-runtime',
  'tailwind',
  'vue',
  'react',
];
const roots = [consumerRoot];
const consumerManifest = await Bun.file(join(consumerRoot, 'package.json')).json();
for (const pattern of ['apps/*/package.json', 'packages/*/package.json']) {
  for await (const manifest of new Bun.Glob(pattern).scan({ cwd: consumerRoot })) {
    roots.push(resolve(consumerRoot, manifest, '..'));
  }
}
const localPackages = new Set<string>();
for (const root of roots) {
  const manifest = await Bun.file(join(root, 'package.json')).json();
  for (const [name, specifier] of Object.entries({
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.overrides,
    ...consumerManifest.overrides,
  })) {
    if (
      !name.startsWith('@neoverse-ui/') ||
      typeof specifier !== 'string' ||
      !specifier.startsWith('file:')
    )
      continue;
    const shortName = name.slice('@neoverse-ui/'.length);
    const specifierRoot = Object.hasOwn(consumerManifest.overrides ?? {}, name)
      ? consumerRoot
      : root;
    const source = await realpath(resolve(specifierRoot, specifier.slice(5)));
    if (source !== (await realpath(join(uiRoot, 'packages', shortName)))) {
      throw new Error(`Local dependency points to another UI checkout: ${name}`);
    }
    localPackages.add(shortName);
  }
}
if (!localPackages.size) throw new Error('No local Neoverse-UI file: dependencies found');

const pending: string[] = [];
const visited = new Set<string>();
for (const root of roots) pending.push(join(root, 'node_modules', '@neoverse-ui'));
const copies = new Map<string, string>();
while (pending.length) {
  const scope = pending.shift();
  if (!scope) break;
  const entries = await readdir(scope).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const name of entries) {
    const installed = await realpath(join(scope, name));
    if (visited.has(installed)) continue;
    visited.add(installed);
    pending.push(join(installed, 'node_modules', '@neoverse-ui'));
    if (localPackages.has(name)) copies.set(installed, name);
  }
}
for (const name of localPackages) {
  if (![...copies.values()].includes(name))
    throw new Error(`Install @neoverse-ui/${name} in the consumer first`);
  if (!packageOrder.includes(name)) throw new Error(`Unsupported local package: ${name}`);
}
if (!process.argv.includes('--skip-build')) {
  // Build prerequisite layers too; consumer manifests need not list transitives.
  const lastPackage = Math.max(...[...localPackages].map((name) => packageOrder.indexOf(name)));
  for (const name of packageOrder.slice(0, lastPackage + 1)) {
    const child = Bun.spawn([process.execPath, 'run', 'build'], {
      cwd: join(uiRoot, 'packages', name),
      stdout: 'inherit',
      stderr: 'inherit',
    });
    if ((await child.exited) !== 0) throw new Error(`UI build failed: ${name}`);
  }
}
let updatedAny = false;
let latestArtifactMtimeMs = 0;
for (const [installed, name] of copies) {
  const source = await realpath(join(uiRoot, 'packages', name));
  if (source !== installed) {
    // Never modify an unrelated checkout reached through a node_modules link.
    await assertInsideConsumerNodeModules(installed, consumerRoot, 'Installed package');
    // Overwrite generated files only. No recursive deletion or source changes.
    const output = join(installed, 'dist');
    const existingOutput = await stat(output).catch(() => undefined);
    if (existingOutput && (await realpath(output)) !== resolve(output)) {
      throw new Error(`Refusing to write through a linked dist directory: ${output}`);
    }
    for await (const file of new Bun.Glob('**/*').scan({
      cwd: join(source, 'dist'),
      onlyFiles: true,
    })) {
      const target = join(output, file);
      const expected = await Bun.file(join(source, 'dist', file)).arrayBuffer();
      const actual = (await Bun.file(target).exists())
        ? await Bun.file(target).arrayBuffer()
        : undefined;
      // Bun also uses hard links. Identical files must not be copied onto themselves.
      if (actual && Buffer.from(expected).equals(Buffer.from(actual))) continue;
      await mkdir(resolve(target, '..'), { recursive: true });
      await copyFile(join(source, 'dist', file), target);
      updatedAny = true;
    }
    const sourceManifest = await Bun.file(join(source, 'package.json')).text();
    const targetManifest = join(installed, 'package.json');
    const actualManifest = (await Bun.file(targetManifest).exists())
      ? await Bun.file(targetManifest).text()
      : undefined;
    if (sourceManifest !== actualManifest) {
      await copyFile(join(source, 'package.json'), targetManifest);
      updatedAny = true;
    }
  }
  for await (const file of new Bun.Glob('**/*').scan({
    cwd: join(source, 'dist'),
    onlyFiles: true,
  })) {
    const installedFile = join(installed, 'dist', file);
    const expected = await Bun.file(join(source, 'dist', file)).arrayBuffer();
    const actual = await Bun.file(installedFile).arrayBuffer();
    if (!Buffer.from(expected).equals(Buffer.from(actual)))
      throw new Error(`Stale UI artifact: ${installedFile}`);
    latestArtifactMtimeMs = Math.max(latestArtifactMtimeMs, (await stat(installedFile)).mtimeMs);
  }
  const manifestInfo = await statLink(join(installed, 'package.json'));
  if (manifestInfo) latestArtifactMtimeMs = Math.max(latestArtifactMtimeMs, manifestInfo.mtimeMs);
  console.log(`[ui:sync] @neoverse-ui/${name}: ${installed}`);
}
await invalidateStaleViteCaches(roots, consumerRoot, updatedAny, latestArtifactMtimeMs);
