<script setup lang="ts">
import { cssVariables } from '@neoverse-ui/tokens';
import { UiSurface } from '@neoverse-ui/vue';
import { useId } from 'vue';
import siteIcon from '../../assets/neoverse-site-icon.png';
import { localize } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { proseCopy } from './prose-copy';

const props = defineProps<LabModuleProps>();
// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; Biome applies React hook rules because the playground also depends on React.
const footnote = useId();
const footnoteRef = `${footnote}-ref`;
const markdownGuide = 'https://commonmark.org/';
const headingSizes = cssVariables.components.prose.headingSize;
</script>

<template>
  <UiSurface
    as="article"
    surface="none"
    data-foundation-prose
    class="neoverse-prose mx-auto w-full max-w-reading"
  >
    <h1>{{ localize(proseCopy.title, props.locale) }}</h1>
    <p>
      {{ localize(proseCopy.intro, props.locale) }}
      <strong>{{ localize(proseCopy.introStrong, props.locale) }}</strong>
      {{ localize(proseCopy.introBridge, props.locale) }}
      <em>{{ localize(proseCopy.introEmphasis, props.locale) }}</em>
      {{ localize(proseCopy.period, props.locale) }}
    </p>
    <blockquote>
      <p>{{ localize(proseCopy.quote, props.locale) }}</p>
      <blockquote>{{ localize(proseCopy.quoteExample, props.locale) }}</blockquote>
    </blockquote>

    <div class="markdown-alert markdown-alert-note" data-callout="note">
      <p class="markdown-alert-title" data-callout-title>
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path
            d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"
          />
        </svg>
        <span>{{ localize(proseCopy.noteTitle, props.locale) }}</span>
      </p>
      <p>{{ localize(proseCopy.noteBody, props.locale) }}</p>
    </div>

    <h2>{{ localize(proseCopy.draftTitle, props.locale) }}</h2>
    <p>
      {{ localize(proseCopy.draftStart, props.locale) }} <code>CHANGELOG.md</code>
      {{ localize(proseCopy.draftBridge, props.locale) }}
      <del>{{ localize(proseCopy.draftOld, props.locale) }}</del>
      {{ localize(proseCopy.draftEnd, props.locale) }}
    </p>
    <ol>
      <li>{{ localize(proseCopy.stepOutcome, props.locale) }}</li>
      <li>
        {{ localize(proseCopy.stepContext, props.locale) }}
        <ul>
          <li>{{ localize(proseCopy.contextAudience, props.locale) }}</li>
          <li>{{ localize(proseCopy.contextAction, props.locale) }}</li>
        </ul>
      </li>
    </ol>
    <p>
      {{ localize(proseCopy.shortFormat, props.locale) }}<br>
      {{ localize(proseCopy.shortFormatExample, props.locale) }}
    </p>
    <pre
      data-language="markdown"
      data-line-numbers
    ><code><span class="line highlighted"><span data-token="keyword">##</span> {{ localize(proseCopy.releaseNoteTitle, props.locale) }}</span>
<span class="line diff remove"><span data-token="deleted">- {{ localize(proseCopy.releaseNoteBefore, props.locale) }}</span></span>
<span class="line diff add"><span data-token="inserted">+ {{ localize(proseCopy.releaseNoteAfter, props.locale) }}</span></span></code></pre>

    <h3>{{ localize(proseCopy.reviewTitle, props.locale) }}</h3>
    <p>
      <strong><em>{{ localize(proseCopy.reviewLead, props.locale) }}</em></strong>
      {{ localize(proseCopy.reviewBody, props.locale)
      }}<sup
        ><a
          :id="footnoteRef"
          :href="`#${footnote}`"
          :aria-label="localize(proseCopy.footnoteLabel, props.locale)"
          role="doc-noteref"
          >1</a
        ></sup
      >
    </p>
    <ul class="list-none">
      <li>
        <label
          ><input type="checkbox" checked disabled>
          {{ localize(proseCopy.reviewComplete, props.locale) }}</label
        >
      </li>
      <li>
        <label
          ><input type="checkbox" disabled>
          {{ localize(proseCopy.reviewPending, props.locale) }}</label
        >
      </li>
    </ul>
    <table>
      <caption>
        {{ localize(proseCopy.tableCaption, props.locale) }}
      </caption>
      <thead>
        <tr>
          <th scope="col">{{ localize(proseCopy.itemHeading, props.locale) }}</th>
          <th scope="col" class="text-center">
            {{ localize(proseCopy.countHeading, props.locale) }}
          </th>
          <th scope="col" class="text-right">
            {{ localize(proseCopy.checkHeading, props.locale) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in proseCopy.checks" :key="row.item.en">
          <td>{{ localize(row.item, props.locale) }}</td>
          <td class="text-center">{{ row.count }}</td>
          <td class="text-right">{{ localize(row.check, props.locale) }}</td>
        </tr>
      </tbody>
    </table>

    <section :aria-label="localize(proseCopy.footnotes, props.locale)" role="doc-endnotes">
      <ol>
        <li :id="footnote" tabindex="-1">
          {{ localize(proseCopy.footnoteBody, props.locale) }}
          <a :href="markdownGuide">{{ markdownGuide }}</a>
          <a
            :href="`#${footnoteRef}`"
            :aria-label="localize(proseCopy.footnoteBack, props.locale)"
            role="doc-backlink"
            >↩</a
          >
        </li>
      </ol>
    </section>

    <details>
      <summary>{{ localize(proseCopy.appendix, props.locale) }}</summary>
      <h4>{{ localize(proseCopy.assetTitle, props.locale) }}</h4>
      <figure>
        <img
          :src="siteIcon"
          :alt="localize(proseCopy.imageAlt, props.locale)"
          width="80"
          height="80"
        >
        <figcaption>{{ localize(proseCopy.imageCaption, props.locale) }}</figcaption>
      </figure>
      <h5>{{ localize(proseCopy.filenameTitle, props.locale) }}</h5>
      <p>
        {{ localize(proseCopy.filenameLead, props.locale) }}
        <strong><code>release.png</code></strong>{{ localize(proseCopy.period, props.locale) }}
      </p>
      <dl>
        <dt><abbr title="Portable Network Graphics">PNG</abbr></dt>
        <dd>{{ localize(proseCopy.imageFormat, props.locale) }}</dd>
        <dt>{{ localize(proseCopy.versionLabel, props.locale) }}</dt>
        <dd><mark>{{ localize(proseCopy.versionNotice, props.locale) }}</mark></dd>
      </dl>
      <h6>{{ localize(proseCopy.keyboardTitle, props.locale) }}</h6>
      <p>
        {{ localize(proseCopy.keyboardLead, props.locale) }} <kbd>Enter</kbd> / <kbd>Space</kbd>
        {{ localize(proseCopy.period, props.locale) }}
      </p>
    </details>

    <hr>
    <p>
      <a href="#foundation-typography">{{ localize(proseCopy.typeLink, props.locale) }}</a>
      ·
      <a href="#composition-reading"
        ><strong>{{ localize(proseCopy.readingLink, props.locale) }}</strong></a
      >
    </p>
    <aside :aria-labelledby="`${footnote}-heading-scale`" class="mt-8 border-t border-subtle pt-5">
      <p :id="`${footnote}-heading-scale`" class="m-0 font-title text-title-md text-primary">
        {{ localize(proseCopy.headingScale, props.locale) }}
      </p>
      <ol class="mt-3 grid list-none gap-3 ps-0">
        <li
          v-for="(size, tag, index) in headingSizes"
          :key="tag"
          class="markdown-heading-row border-b border-subtle pb-3"
        >
          <span class="font-code text-caption text-secondary">
            <span class="sr-only">{{ tag.toUpperCase() }}</span>
            <span aria-hidden="true">{{ '#'.repeat(index + 1) }}</span>
          </span>
          <component :is="tag" aria-hidden="true" :data-markdown-heading="tag" class="m-0">
            {{ localize(proseCopy.headingSample, props.locale) }}
          </component>
          <span class="col-start-2 font-code text-caption text-secondary">{{ size }}</span>
        </li>
      </ol>
    </aside>
  </UiSurface>
</template>

<style scoped>
.markdown-heading-row {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: baseline;
  column-gap: var(--neoverse-space-3);
  row-gap: var(--neoverse-space-1);
}

.markdown-heading-row > :first-child {
  min-inline-size: 6ch;
}
</style>
