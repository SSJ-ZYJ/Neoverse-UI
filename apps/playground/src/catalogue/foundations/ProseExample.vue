<script setup lang="ts">
import { cssVariables } from '@neoverse-ui/tokens';
import { UiSurface } from '@neoverse-ui/vue';
import { useId } from 'vue';
import siteIcon from '../../assets/neoverse-site-icon.png';
import { localize } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import ProseSyntax from './ProseSyntax.vue';
import { proseCopy } from './prose-copy';

const props = defineProps<LabModuleProps>();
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
    <ProseSyntax :locale="props.locale" example="heading1" />
    <h1>{{ localize(proseCopy.title, props.locale) }}</h1>
    <ProseSyntax :locale="props.locale" example="paragraph" />
    <p>
      {{ localize(proseCopy.intro, props.locale) }}
      <strong>{{ localize(proseCopy.introStrong, props.locale) }}</strong>
      {{ localize(proseCopy.introBridge, props.locale) }}
      <em>{{ localize(proseCopy.introEmphasis, props.locale) }}</em>
      {{ localize(proseCopy.period, props.locale) }}
    </p>
    <ProseSyntax :locale="props.locale" example="quotes" />
    <blockquote>
      <p>{{ localize(proseCopy.quote, props.locale) }}</p>
      <blockquote>{{ localize(proseCopy.quoteExample, props.locale) }}</blockquote>
    </blockquote>

    <ProseSyntax :locale="props.locale" example="heading2" />
    <h2>{{ localize(proseCopy.draftTitle, props.locale) }}</h2>
    <ProseSyntax :locale="props.locale" example="inlineCodeAndStrike" />
    <p>
      {{ localize(proseCopy.draftStart, props.locale) }} <code>CHANGELOG.md</code>
      {{ localize(proseCopy.draftBridge, props.locale) }}
      <del>{{ localize(proseCopy.draftOld, props.locale) }}</del>
      {{ localize(proseCopy.draftEnd, props.locale) }}
    </p>
    <ProseSyntax :locale="props.locale" example="lists" />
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
    <ProseSyntax :locale="props.locale" example="hardBreak" />
    <p>
      {{ localize(proseCopy.shortFormat, props.locale) }}<br>
      {{ localize(proseCopy.shortFormatExample, props.locale) }}
    </p>
    <ProseSyntax :locale="props.locale" example="fencedCode" />
    <pre><code>{{ localize(proseCopy.releaseNote, props.locale) }}</code></pre>

    <ProseSyntax :locale="props.locale" example="heading3" />
    <h3>{{ localize(proseCopy.reviewTitle, props.locale) }}</h3>
    <ProseSyntax :locale="props.locale" example="emphasisAndFootnote" />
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
    <ProseSyntax :locale="props.locale" example="tasks" />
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
    <ProseSyntax :locale="props.locale" example="table" />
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

    <ProseSyntax :locale="props.locale" example="footnoteAndAutolink" />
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

    <ProseSyntax :locale="props.locale" example="disclosure" />
    <details>
      <summary>{{ localize(proseCopy.appendix, props.locale) }}</summary>
      <ProseSyntax :locale="props.locale" example="heading4" />
      <h4>{{ localize(proseCopy.assetTitle, props.locale) }}</h4>
      <ProseSyntax :locale="props.locale" example="image" />
      <figure>
        <img
          :src="siteIcon"
          :alt="localize(proseCopy.imageAlt, props.locale)"
          width="80"
          height="80"
        >
        <figcaption>{{ localize(proseCopy.imageCaption, props.locale) }}</figcaption>
      </figure>
      <ProseSyntax :locale="props.locale" example="heading5" />
      <h5>{{ localize(proseCopy.filenameTitle, props.locale) }}</h5>
      <ProseSyntax :locale="props.locale" example="boldCode" />
      <p>
        {{ localize(proseCopy.filenameLead, props.locale) }}
        <strong><code>release.png</code></strong>{{ localize(proseCopy.period, props.locale) }}
      </p>
      <ProseSyntax :locale="props.locale" example="definitions" />
      <dl>
        <dt><abbr title="Portable Network Graphics">PNG</abbr></dt>
        <dd>{{ localize(proseCopy.imageFormat, props.locale) }}</dd>
        <dt>{{ localize(proseCopy.versionLabel, props.locale) }}</dt>
        <dd><mark>{{ localize(proseCopy.versionNotice, props.locale) }}</mark></dd>
      </dl>
      <ProseSyntax :locale="props.locale" example="heading6" />
      <h6>{{ localize(proseCopy.keyboardTitle, props.locale) }}</h6>
      <ProseSyntax :locale="props.locale" example="keyboard" />
      <p>
        {{ localize(proseCopy.keyboardLead, props.locale) }} <kbd>Enter</kbd> / <kbd>Space</kbd>
        {{ localize(proseCopy.period, props.locale) }}
      </p>
    </details>

    <ProseSyntax :locale="props.locale" example="rule" />
    <hr>
    <ProseSyntax :locale="props.locale" example="links" />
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
      <ol role="list" class="mt-3 grid list-none gap-3 ps-0">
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

.neoverse-prose [data-prose-syntax] + *:not(table) {
  margin-block-start: 0;
}

.neoverse-prose [data-prose-syntax]:has(+ :is(h2, h3)) {
  margin-block-start: var(--neoverse-space-8);
}
</style>
