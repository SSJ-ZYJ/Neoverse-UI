<script setup lang="ts">
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();

const copy = {
  titledTitle: localized(
    'Titled code block with line numbers & syntax tokens',
    '带标题栏、行号与语法着色的代码块',
  ),
  titledDesc: localized(
    'Use .neoverse-code-block or figure[data-code-block] for file titles, language badges, highlighted focus lines, and semantic syntax tokens.',
    '使用 .neoverse-code-block 或 figure[data-code-block] 展示文件名标题栏、语言角标、重点高亮行与语义语法高亮。',
  ),
  diffTitle: localized('GFM Diff block', 'GFM Diff 变更对照块'),
  diffDesc: localized(
    'Combine .line.diff.remove and .line.diff.add with line numbers to show before/after changes across all materials.',
    '结合 .line.diff.remove 与 .line.diff.add 配合行号槽，清晰呈现前后代码差异。',
  ),
  standaloneTitle: localized(
    'Standalone fenced pre[data-language]',
    '独立围栏代码块 pre[data-language]',
  ),
  standaloneDesc: localized(
    'Bare fenced code blocks inside .neoverse-prose automatically render a quiet corner language label and scroll locally on overflow.',
    '.neoverse-prose 内的独立 <pre data-language> 自动展示右上角语言标识，并在超宽时局部横向滚动。',
  ),
} as const;
</script>

<template>
  <div class="neoverse-prose grid min-w-0 gap-8" data-content-code-block>
    <section class="grid min-w-0 gap-2">
      <h3 class="m-0 text-title-sm font-title text-primary">
        {{ localize(copy.titledTitle, props.locale) }}
      </h3>
      <p class="m-0 text-body-sm text-secondary">
        {{ localize(copy.titledDesc, props.locale) }}
      </p>
      <figure class="neoverse-code-block m-0" data-code-block data-line-numbers>
        <figcaption class="neoverse-code-block__header" data-code-block-header>
          <span class="neoverse-code-block__title">packages/tokens/src/materials/scope.ts</span>
          <span class="neoverse-code-block__language">TypeScript</span>
        </figcaption>
        <pre
        ><code><span class="line"><span data-token="comment">// Resolve material scope without overriding explicit presets.</span></span>
<span class="line"><span data-token="keyword">export</span> <span data-token="keyword">function</span> <span data-token="function">resolveMaterial</span><span data-token="punctuation">(</span><span data-token="variable">scope</span><span data-token="punctuation">:</span> <span data-token="type">MaterialScope</span><span data-token="punctuation">)</span> <span data-token="punctuation">{</span></span>
<span class="line highlighted">  <span data-token="keyword">const</span> <span data-token="variable">tier</span> <span data-token="operator">=</span> <span data-token="variable">scope</span><span data-token="punctuation">.</span><span data-token="property">tier</span> <span data-token="operator">??</span> <span data-token="string">'elevated'</span><span data-token="punctuation">;</span></span>
<span class="line">  <span data-token="keyword">return</span> <span data-token="punctuation">{</span> <span data-token="property">material</span><span data-token="punctuation">:</span> <span data-token="variable">scope</span><span data-token="punctuation">.</span><span data-token="property">mode</span><span data-token="punctuation">,</span> <span data-token="property">tier</span><span data-token="punctuation">,</span> <span data-token="property">blur</span><span data-token="punctuation">:</span> <span data-token="number">16</span> <span data-token="punctuation">}</span><span data-token="punctuation">;</span></span>
<span class="line"><span data-token="punctuation">}</span></span></code></pre>
      </figure>
    </section>

    <section class="grid min-w-0 gap-2">
      <h3 class="m-0 text-title-sm font-title text-primary">
        {{ localize(copy.diffTitle, props.locale) }}
      </h3>
      <p class="m-0 text-body-sm text-secondary">
        {{ localize(copy.diffDesc, props.locale) }}
      </p>
      <figure class="neoverse-code-block m-0" data-code-block data-line-numbers>
        <figcaption class="neoverse-code-block__header" data-code-block-header>
          <span class="neoverse-code-block__title">themes/light.css</span>
          <span class="neoverse-code-block__language">Diff</span>
        </figcaption>
        <pre><code><span class="line">  --neoverse-color-accent-primary: #3d95e6;</span>
<span class="line diff remove"><span data-token="deleted">- --neoverse-color-accent-tertiary: #7c6ee6;</span></span>
<span class="line diff add"><span data-token="inserted">+ --neoverse-color-accent-tertiary: var(--neoverse-color-violet-500);</span></span>
<span class="line">  --neoverse-color-accent-tertiary-foreground: var(--neoverse-color-white);</span></code></pre>
      </figure>
    </section>

    <section class="grid min-w-0 gap-2">
      <h3 class="m-0 text-title-sm font-title text-primary">
        {{ localize(copy.standaloneTitle, props.locale) }}
      </h3>
      <p class="m-0 text-body-sm text-secondary">
        {{ localize(copy.standaloneDesc, props.locale) }}
      </p>
      <pre
        class="m-0"
        data-language="bash"
      ><code><span class="line"><span data-token="function">bun</span> run build <span data-token="operator">&amp;&amp;</span> <span data-token="function">bun</span> run check <span data-token="operator">&amp;&amp;</span> <span data-token="function">bun</span> run test:e2e --project=desktop tests/e2e/materials/component-materials.spec.ts</span></code></pre>
    </section>
  </div>
</template>
