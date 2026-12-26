import { randomUUID } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  watch,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

interface ConsumerManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Record<string, string>;
}

/** Resolve the same workspace dependencies for the Bun CLI and Node development server */
export function readConsumerPackages(consumerRoot: string) {
  const roots = [consumerRoot];
  for (const group of ['apps', 'packages']) {
    const parent = join(consumerRoot, group);
    if (!existsSync(parent)) continue;
    for (const entry of readdirSync(parent)) {
      const root = join(parent, entry);
      if (existsSync(join(root, 'package.json'))) roots.push(root);
    }
  }

  const dependencies: { name: string; source: string }[] = [];
  let overrides: ConsumerManifest['overrides'];
  for (const root of roots) {
    const manifest: ConsumerManifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    if (root === consumerRoot) overrides = manifest.overrides;
    for (const [name, specifier] of Object.entries({
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.overrides,
      ...overrides,
    })) {
      if (
        !name.startsWith('@neoverse-ui/') ||
        typeof specifier !== 'string' ||
        !specifier.startsWith('file:')
      )
        continue;
      const base = overrides && Object.hasOwn(overrides, name) ? consumerRoot : root;
      dependencies.push({
        name: name.slice('@neoverse-ui/'.length),
        source: resolve(base, specifier.slice(5)),
      });
    }
  }
  return { roots, dependencies };
}

const signalName = 'sync.json';

function signalDirectory(consumerRoot: string): string {
  let directory = realpathSync(consumerRoot);
  for (const name of ['node_modules', '.cache', 'neoverse-ui']) {
    directory = join(directory, name);
    if (lstatSync(directory, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`Refusing to use a linked UI sync directory: ${directory}`);
    }
  }
  mkdirSync(directory, { recursive: true });
  return directory;
}

/** Publish one complete batch by replacing the marker on the same filesystem */
export function publishConsumerSync(consumerRoot: string): void {
  const directory = signalDirectory(consumerRoot);
  const id = randomUUID();
  const temporary = join(directory, `${id}.tmp`);
  try {
    writeFileSync(temporary, JSON.stringify({ id }), { flag: 'wx' });
    renameSync(temporary, join(directory, signalName));
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

/** Watch only future local syncs and return a disposer for the server close hook */
export function watchConsumerSync(consumerRoot: string, onSync: () => void): () => void {
  if (!readConsumerPackages(consumerRoot).dependencies.length) return () => undefined;
  const directory = signalDirectory(consumerRoot);
  const marker = join(directory, signalName);
  let previous: string | undefined;
  function observe(initial: boolean) {
    let signal: { id?: unknown } | null;
    try {
      signal = JSON.parse(readFileSync(marker, 'utf8'));
    } catch (error) {
      if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === 'ENOENT')
        return;
      throw error;
    }
    const id = signal?.id;
    if (typeof id !== 'string' || !id || id === previous) return;
    previous = id;
    if (!initial) onSync();
  }
  observe(true);
  // A file watch would stay attached to the old inode after the first replacement.
  const watcher = watch(directory, { persistent: false }, (_event, filename) => {
    if (filename === null || filename === signalName) observe(false);
  });
  observe(false);
  return () => watcher.close();
}
