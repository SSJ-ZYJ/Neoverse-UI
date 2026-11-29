<script setup lang="ts">
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();

const copy = {
  alertsHeading: localized('GitHub Flavored Markdown Alerts', 'GFM 语义提示块'),
  alertsDesc: localized(
    'Supports [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], and [!CAUTION] via .neoverse-callout, .markdown-alert, or [data-callout].',
    '支持 [!NOTE]、[!TIP]、[!IMPORTANT]、[!WARNING]、[!CAUTION] 五种 GFM 语义提示块，兼容 .neoverse-callout、.markdown-alert 与 [data-callout]。',
  ),
  quotesHeading: localized('Neutral block quotes', '中性引用与嵌套引用'),
  quotesDesc: localized(
    'Standard Markdown blockquotes stay neutral and quiet so semantic GFM callouts stand out clearly.',
    '标准 Markdown 引用保持中性安静，让带语义色标与微染底色的 GFM 提示块形成明确区分。',
  ),
  quoteBody: localized(
    'Shared materials own consistency across Solid, Frosted, and Aurora Glass; content blocks own reading hierarchy.',
    '共享材质负责实体、磨砂与极光玻璃的一致性，内容块负责清晰的阅读层级。',
  ),
  nestedQuote: localized(
    'Nested quotes keep a slimmer inner rail without stacking another backdrop layer.',
    '嵌套引用采用更细的竖条，不叠加第二层背景滤镜。',
  ),
} as const;

const alerts = [
  {
    type: 'note',
    syntax: '[!NOTE]',
    title: localized('Note', '说明'),
    body: localized(
      'Useful information that readers should know, even when skimming a document.',
      '提供背景补充信息，即使读者快速浏览文档也能抓住要点。',
    ),
  },
  {
    type: 'tip',
    syntax: '[!TIP]',
    title: localized('Tip', '建议'),
    body: localized(
      'Helpful advice for doing things better or faster with shared semantic tokens.',
      '提供更高效的使用建议，例如优先复用共享语义令牌而非硬编码样式。',
    ),
  },
  {
    type: 'important',
    syntax: '[!IMPORTANT]',
    title: localized('Important', '重要'),
    body: localized(
      'Key information users need to know to achieve their goal, highlighted with the violet accent scale.',
      '强调达成目标不可或缺的关键前置信息，采用紫色基础色板对应的强调语义呈现。',
    ),
  },
  {
    type: 'warning',
    syntax: '[!WARNING]',
    title: localized('Warning', '警告'),
    body: localized(
      'Urgent info that needs immediate user attention to avoid visual regressions or broken focus paths.',
      '提醒需要立即关注的风险点，避免出现对比度不足或焦点路径中断。',
    ),
  },
  {
    type: 'caution',
    syntax: '[!CAUTION]',
    title: localized('Caution', '危险注意'),
    body: localized(
      'Advises about risks or negative outcomes of certain actions, such as destructive token overrides.',
      '警示高风险操作可能带来的负面后果，例如破坏性覆盖共享材质令牌。',
    ),
  },
] as const;
</script>

<template>
  <div class="neoverse-prose grid min-w-0 gap-8" data-content-callout>
    <section class="grid min-w-0 gap-3">
      <header class="grid gap-1">
        <h3 class="m-0 text-title-sm font-title text-primary">
          {{ localize(copy.alertsHeading, props.locale) }}
        </h3>
        <p class="m-0 text-body-sm text-secondary">
          {{ localize(copy.alertsDesc, props.locale) }}
        </p>
      </header>

      <div class="grid min-w-0 gap-4">
        <div
          v-for="alert in alerts"
          :key="alert.type"
          :class="[
            'neoverse-callout',
            `neoverse-callout--${alert.type}`,
            'markdown-alert',
            `markdown-alert-${alert.type}`,
            'm-0',
          ]"
          :data-callout="alert.type"
        >
          <p class="neoverse-callout__title markdown-alert-title" data-callout-title>
            <svg
              v-if="alert.type === 'note'"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"
              />
            </svg>
            <svg
              v-else-if="alert.type === 'tip'"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"
              />
            </svg>
            <svg
              v-else-if="alert.type === 'important'"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"
              />
            </svg>
            <svg
              v-else-if="alert.type === 'warning'"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"
              />
            </svg>
            <svg v-else viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path
                d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"
              />
            </svg>
            <span>{{ localize(alert.title, props.locale) }}</span>
            <code class="ms-auto text-caption opacity-80">{{ alert.syntax }}</code>
          </p>
          <p>{{ localize(alert.body, props.locale) }}</p>
        </div>
      </div>
    </section>

    <section class="grid min-w-0 gap-3">
      <header class="grid gap-1">
        <h3 class="m-0 text-title-sm font-title text-primary">
          {{ localize(copy.quotesHeading, props.locale) }}
        </h3>
        <p class="m-0 text-body-sm text-secondary">
          {{ localize(copy.quotesDesc, props.locale) }}
        </p>
      </header>
      <blockquote class="m-0">
        <p>{{ localize(copy.quoteBody, props.locale) }}</p>
        <blockquote>{{ localize(copy.nestedQuote, props.locale) }}</blockquote>
      </blockquote>
    </section>
  </div>
</template>
