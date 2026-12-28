import { mkdir } from 'node:fs/promises';

const packageDirectory = new URL('../', import.meta.url);
const sourceDirectory = new URL('src/', packageDirectory);
const outputDirectory = new URL('dist/', packageDirectory);

await mkdir(outputDirectory, { recursive: true });

// Both cross-origin themes must work as a single stylesheet.
const feedback = await Bun.file(new URL('feedback.css', sourceDirectory)).text();
await Promise.all(
  ['giscus-light.css', 'giscus-dark.css'].map(async (fileName) => {
    const theme = await Bun.file(new URL(fileName, sourceDirectory)).text();
    await Bun.write(new URL(fileName, outputDirectory), `${theme}\n${feedback}`);
  }),
);
