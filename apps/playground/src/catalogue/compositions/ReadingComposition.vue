<script setup lang="ts">
import {
  type CodeBlockVariant,
  UiCodeBlock,
  UiDisclosure,
  UiProse,
  UiSurface,
  UiTable,
} from '@neoverse-ui/vue';
import { computed } from 'vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import HighlightedSource from '../../features/usage/HighlightedSource.vue';

const props = defineProps<LabModuleProps>();
const article = moduleCopy.composition.scenes.docsArticleHeader;
const copy = computed(() =>
  props.locale === 'zh'
    ? {
        boundary: '先决定材质的作用范围',
        intro: '在工作区根元素设置',
        detail:
          '。卡片、工具组和表格会分别选择适合自己的表面。只想改变一处时，在对应区域重新指定材质。',
        codeLanguage: '代码语言',
        copy: '复制',
        copied: '已复制',
        caption: '工作区中的表面分工',
        columns: ['任务', '组件', '使用方式'],
        rows: [
          ['组织操作', 'UiControlSurface', '工具组绘制一层背景，次要操作使用幽灵按钮。'],
          ['展示摘要', 'UiCard', '用标题和间距区分内容，避免在同一张卡片内重复套卡。'],
          ['浏览数据', 'UiTable', '表格自带表面，宽表在自己的容器中滚动。'],
        ],
        question: '为什么切换材质后仍能看到玻璃？',
        answer:
          '显式表面会覆盖当前元素的自动选择，但不改变后代的材质。要跟随外层设置，请将表面设为 auto。若只需要布局，使用 none。',
        next: '试用表面预设',
      }
    : {
        boundary: 'Choose the scope first',
        intro: 'Set',
        detail:
          ' on the workspace root. Cards, tool groups, and tables each pick a surface for their role. Set a closer scope only where the material needs to change.',
        codeLanguage: 'Code language',
        copy: 'Copy',
        copied: 'Copied',
        caption: 'Surface ownership in a workspace',
        columns: ['Task', 'Component', 'Usage'],
        rows: [
          [
            'Group actions',
            'UiControlSurface',
            'Use one tray with ghost buttons for secondary actions.',
          ],
          [
            'Show a summary',
            'UiCard',
            'Separate sections with headings and space instead of nested cards.',
          ],
          [
            'Browse records',
            'UiTable',
            'The table paints its own surface and scrolls inside its container.',
          ],
        ],
        question: 'Why do I still see Glass after switching materials?',
        answer:
          'An explicit surface overrides automatic selection on that element, not its descendants. Use auto to follow the scope or none for layout without paint.',
        next: 'Try the surface presets',
      },
);
const variants: readonly CodeBlockVariant[] = [
  {
    language: 'vue',
    label: 'Vue',
    code: '<section :data-neoverse-material="material">\n  <UiControlSurface>\n    <UiButton variant="ghost" @click="review">Review</UiButton>\n  </UiControlSurface>\n  <UiCard>{{ summary }}</UiCard>\n</section>',
  },
  {
    language: 'tsx',
    label: 'React',
    code: '<section data-neoverse-material={material}>\n  <UiControlSurface>\n    <UiButton variant="ghost" onClick={review}>Review</UiButton>\n  </UiControlSurface>\n  <UiCard>{summary}</UiCard>\n</section>',
  },
];
</script>

<template>
  <div class="min-w-0 px-3" data-reading-composition>
    <UiProse data-reading-prose>
      <h3>{{ localize(article.title, props.locale) }}</h3>
      <p>{{ localize(article.summary, props.locale) }}</p>
      <h4>{{ copy.boundary }}</h4>
      <p data-reading-long-inline>
        {{ copy.intro }} <code>data-neoverse-material</code>{{ copy.detail }}
      </p>
      <UiCodeBlock
        title="Workspace"
        appearance="stacked"
        :variants="variants"
        :language-label="copy.codeLanguage"
        :copy-label="copy.copy"
        :copied-label="copy.copied"
      >
        <template #variant="{ code, language }">
          <HighlightedSource :code="code" :language="language" />
        </template>
      </UiCodeBlock>
      <UiSurface surface="none" class="playground-data-table-surface my-5">
        <UiTable :caption="copy.caption" :aria-label="copy.caption" data-reading-table>
          <thead>
            <tr>
              <th v-for="column in copy.columns" :key="column">{{ column }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in copy.rows" :key="row[0]">
              <td v-for="cell in row" :key="cell">{{ cell }}</td>
            </tr>
          </tbody>
        </UiTable>
      </UiSurface>
      <UiDisclosure :summary="copy.question" data-reading-disclosure>
        <p>{{ copy.answer }}</p>
      </UiDisclosure>
      <p><a data-reading-surface-link href="#materials-surface">{{ copy.next }}</a></p>
    </UiProse>
  </div>
</template>
