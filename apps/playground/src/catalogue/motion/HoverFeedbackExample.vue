<script setup lang="ts">
import { UiCodeBlock, UiSurface } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { interactionRules } from '../../content/interaction-rules';
import { type Locale, localize, localized } from '../../content/locale';
import ExampleTabs from '../../features/site/ExampleTabs.vue';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import HighlightedSource from '../../features/usage/HighlightedSource.vue';

const props = defineProps<{ locale: Locale }>();
const inline = document.documentElement.dataset.playgroundView !== 'site';
const copy = {
  footer: localized('Footer links', '页脚链接'),
  colors: localized('Colors', '色彩'),
  typography: localized('Typography', '排版'),
  motion: localized('Motion', '动效'),
  source: localized('Stylesheet', '样式来源'),
  inline: localized('Inline links', '正文链接'),
  before: localized('See how ', '查看'),
  prose: localized('reading styles', '正文排版'),
  after: localized(' handle links across multiple lines.', '如何处理跨行链接。'),
  row: localized('Navigation rows', '导航行'),
  breadcrumb: localized('Breadcrumb', '面包屑导航'),
  usage: localized('Use in your project', '在项目中使用'),
  setup: localized(
    'Built-in controls already include feedback. Use one class on a custom link or row. The Vue, React and Tailwind stylesheets all include these classes.',
    '内置组件已自带反馈。自定义链接或列表行只需添加一个类，Vue、React 和 Tailwind 样式均已包含这些类。',
  ),
  privacy: localized('Privacy', '隐私政策'),
  policy: localized('When to use feedback', '交互反馈的使用边界'),
  press: localized(
    'Press overrides hover until release. Use Tab to check focus and choose a code language to see a persistent selection.',
    '按压反馈优先于悬停，松开后恢复。用 Tab 检查焦点，再切换下方代码语言，观察持续选中状态。',
  ),
  settings: localized('Settings', '设置'),
  language: localized('Code language', '代码语言'),
  copy: localized('Copy code', '复制代码'),
  copied: localized('Copied', '已复制'),
} as const;
const t = (key: keyof typeof copy) => localize(copy[key], props.locale);

const snippets = computed(() => {
  function markup(tag: string, attribute: string, destination: string) {
    const link = (name: string, path: string, label: string) =>
      `<${tag} ${attribute}="${name}" ${destination}="${path}">${label}</${tag}>`;
    const content = [
      `<p>${t('before')}${link('ui-hover-underline', '/guide', t('prose'))}${t('after')}</p>`,
      `<nav>${link('ui-hover-wash', '/settings', t('settings'))}</nav>`,
      `<footer>${link('ui-hover-link', '/privacy', t('privacy'))}</footer>`,
    ].join('\n');
    return attribute === 'className' ? `<>\n${content}\n</>` : content;
  }
  return [
    { language: 'html', label: 'HTML', code: markup('a', 'class', 'href') },
    { language: 'vue', label: 'Nuxt', code: markup('NuxtLink', 'class', 'to') },
    { language: 'tsx', label: 'React', code: markup('a', 'className', 'href') },
    { language: 'css', label: 'CSS', code: "@import '@neoverse-ui/tailwind/index.css';" },
  ];
});
</script>

<template>
  <div class="grid min-w-0 gap-6" data-specimen-hover>
    <section class="grid gap-2">
      <LabSpecimenHeader :title="t('policy')" />
      <ul class="grid list-disc gap-2 ps-5 text-body-sm text-secondary">
        <li v-for="rule in interactionRules" :key="rule.en">{{ rule[locale] }}</li>
        <li>{{ t('press') }}</li>
      </ul>
    </section>
    <ExampleTabs :locale="locale" :inline="inline">
      <UiSurface
        surface="auto"
        data-neoverse-surface-hover="static"
        class="@container min-w-0 rounded-card px-5"
      >
        <dl class="divide-y divide-subtle" @click.prevent @auxclick.middle.prevent>
          <div class="grid items-center gap-3 py-5 @md:grid-cols-[12rem_minmax(0,1fr)]">
            <dt class="grid gap-1">
              <span class="text-title-sm font-title text-primary">{{ t('footer') }}</span>
              <code class="font-mono text-caption text-muted">ui-hover-link</code>
            </dt>
            <dd class="min-w-0">
              <footer class="grid gap-2 text-body-sm text-muted" data-contract-hover="footer">
                <div class="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <span>© Neoverse UI</span>
                  <a class="ui-hover-link" href="#foundation-colors">{{ t('colors') }}</a>
                  <a class="ui-hover-link" href="#foundation-typography">{{ t('typography') }}</a>
                  <a class="ui-hover-link" href="#foundation-motion">{{ t('motion') }}</a>
                </div>
                <div class="flex min-w-0 flex-wrap items-baseline gap-2">
                  <span>{{ t('source') }}</span>
                  <a
                    class="ui-hover-link"
                    href="https://github.com/SSJ-ZYJ/Neoverse-UI/blob/HEAD/packages/tailwind/src/components.css"
                    >@neoverse-ui/tailwind/components.css</a
                  >
                </div>
              </footer>
            </dd>
          </div>
          <div class="grid items-center gap-3 py-5 @md:grid-cols-[12rem_minmax(0,1fr)]">
            <dt class="grid gap-1">
              <span class="text-title-sm font-title text-primary">{{ t('inline') }}</span>
              <code class="font-mono text-caption text-muted">ui-hover-underline</code>
            </dt>
            <dd class="text-body-md text-secondary">
              {{ t('before')
              }}<a
                class="ui-hover-underline"
                href="#foundation-prose"
                data-contract-hover="underline"
                >{{
                  t('prose')
                }}</a
              >{{ t('after') }}
            </dd>
          </div>
          <div class="grid items-center gap-3 py-5 @md:grid-cols-[12rem_minmax(0,1fr)]">
            <dt class="grid gap-1">
              <span class="text-title-sm font-title text-primary">{{ t('row') }}</span>
              <code class="font-mono text-caption text-muted">ui-hover-wash</code>
            </dt>
            <dd>
              <a
                class="ui-hover-wash flex items-center justify-between gap-2 rounded-control px-3 py-2 text-body-md text-primary"
                href="#controls-breadcrumb"
                data-contract-hover="wash"
              >
                {{ t('breadcrumb') }}
                <svg
                  aria-hidden="true"
                  class="size-4 text-secondary"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="m6 3 5 5-5 5"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </a>
            </dd>
          </div>
        </dl>
      </UiSurface>
      <template #code>
        <section class="grid min-w-0 gap-3">
          <LabSpecimenHeader :title="t('usage')" :description="t('setup')" />
          <UiCodeBlock
            :variants="snippets"
            :language-label="t('language')"
            :copy-label="t('copy')"
            :copied-label="t('copied')"
            wrap
          >
            <template #variant="{ code, language }">
              <HighlightedSource :code="code" :language="language" />
            </template>
          </UiCodeBlock>
        </section>
      </template>
    </ExampleTabs>
  </div>
</template>
