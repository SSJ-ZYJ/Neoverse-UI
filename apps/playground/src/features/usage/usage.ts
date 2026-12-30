import { adapterPackageNames } from '../../content/playground-content.ts';

/** A self-contained example for both adapters, without file-level boilerplate. */
export interface Usage {
  readonly imports: readonly string[];
  readonly vue: string;
  readonly react: string;
  readonly vueSetup?: string;
  readonly reactSetup?: string;
}

function indent(source: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);
  return source.replace(/^(.+)$/gm, `${prefix}$1`);
}

/** Produce a complete application file for the chosen framework. */
export function usageSource(example: Usage, framework: keyof typeof adapterPackageNames) {
  const name = adapterPackageNames[framework];
  const imports = `import { ${example.imports.join(', ')} } from '${name}';\nimport '${name}/index.css';`;
  if (framework === 'vue') {
    const setup = example.vueSetup ?? '';
    const refs = /\bref[<(]/.test(setup) ? "import { ref } from 'vue';\n" : '';
    return `<script setup lang="ts">
${refs}${imports}${setup ? `\n\n${setup}` : ''}
</script>

<template>
${indent(example.vue, 2)}
</template>`;
  }
  const setup = example.reactSetup ?? '';
  const state = /\buseState[<(]/.test(setup) ? "import { useState } from 'react';\n" : '';
  return `${state}${imports}

export default function App() {
${setup ? `${indent(setup, 2)}\n` : ''}  return (
${indent(example.react, 4)}
  );
}`;
}
