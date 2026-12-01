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
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();
const copy = computed(() =>
  props.locale === 'zh'
    ? {
        content: '正文语义',
        widthRole: '正文样式只负责排版语义，阅读宽度由 max-w-reading 单独控制。',
        codeLanguage: '代码语言',
        codeTitle: 'theme',
        copy: '复制',
        copied: '已复制',
        quote: '共享材质负责一致性，内容组件负责阅读语义。',
        details: '实现说明',
        detail: '表格和长代码在各自容器内滚动，不撑宽文章。',
        abbreviation: '设计系统',
        abbreviationTitle: 'Design System',
        terms: [
          ['阅读语义', '标题、列表、定义、引用和内联内容由正文层统一排版。'],
          ['产品布局', '文章宽度、路由、目录与业务内容仍由 Consumer 负责。'],
        ],
        nested: '嵌套列表保持更紧凑的垂直节奏。',
        tableCaption: '共享职责与产品职责边界',
        columns: ['组件', '共享职责', '产品职责'],
        rows: [
          ['代码块', '颜色、边框、语言切换、标题与复制按钮', '语法高亮、长代码降级与语言渲染'],
          ['导航组', 'Surface、导航项与选中反馈', '站内路由、外链目标、内容布局、分析与权限处理'],
        ],
        notes: [
          '提示：保留代码中的空行。',
          '建议：使用语义 Token。',
          '重要：正文不叠加多层模糊。',
          '警告：表格内容可能超出视口。',
          '注意：复制需要浏览器剪贴板权限。',
        ],
        next: '查看 Surface 契约',
      }
    : {
        content: 'Content semantics',
        widthRole: 'Prose owns reading semantics; max-w-reading controls line length separately.',
        codeLanguage: 'Code language',
        codeTitle: 'theme',
        copy: 'Copy',
        copied: 'Copied',
        quote: 'Shared materials own consistency; content components own reading semantics.',
        details: 'Implementation notes',
        detail:
          'Tables and long code scroll inside their own containers without widening the article.',
        abbreviation: 'design system',
        abbreviationTitle: 'Design System',
        terms: [
          [
            'Reading semantics',
            'Headings, lists, definitions, quotes, and inline content share one prose layer.',
          ],
          [
            'Product layout',
            'Article width, routing, table of contents, and business content stay with the consumer.',
          ],
        ],
        nested: 'Nested lists keep a tighter vertical rhythm.',
        tableCaption: 'Shared and product responsibility boundary',
        columns: ['Component', 'Shared responsibility', 'Product responsibility'],
        rows: [
          [
            'Code block',
            'Colors, borders, language tabs, titles, and copy control',
            'Syntax highlighting, long-code fallback, and language rendering',
          ],
          [
            'Navigation group',
            'Surface, navigation items, and selection feedback',
            'Internal routes, external destinations, content layout, analytics, and permissions',
          ],
        ],
        notes: [
          'Note: preserve blank lines in code.',
          'Tip: use semantic tokens.',
          'Important: avoid stacking backdrop filters.',
          'Warning: table content can exceed the viewport.',
          'Caution: copying requires clipboard access.',
        ],
        next: 'Read the Surface contract',
      },
);
const codeVariants: readonly CodeBlockVariant[] = [
  {
    language: 'javascript',
    label: 'JavaScript',
    code: 'const theme = "system";\n\nconst readingPreferences = { lineLength: 72, preserveBlankLines: true, overflow: "local" };\n\nexport { theme, readingPreferences };',
  },
  {
    language: 'typescript',
    label: 'TypeScript',
    code: 'export const theme: string = "system";\n\nexport const readingPreferences: Readonly<Record<string, string | number | boolean>> = { lineLength: 72, preserveBlankLines: true, overflow: "local" };',
  },
];
</script>

<template>
  <div class="min-w-0" data-reading-composition>
    <UiProse data-reading-prose>
      <h4>{{ copy.content }}</h4>
      <p>
        {{ copy.widthRole }} <code>max-w-reading</code>
        <abbr :title="copy.abbreviationTitle">{{ copy.abbreviation }}</abbr>
      </p>
      <p data-reading-long-inline>
        <code>@neoverse-ui/tailwind/prose.css?contract=reading-foundation-and-local-overflow</code>
      </p>

      <UiCodeBlock
        :title="copy.codeTitle"
        appearance="stacked"
        :variants="codeVariants"
        :language-label="copy.codeLanguage"
        :copy-label="copy.copy"
        :copied-label="copy.copied"
      />

      <blockquote>{{ copy.quote }}</blockquote>

      <ul>
        <li v-for="(note, index) in copy.notes" :key="note">
          {{ note }}
          <ul v-if="index === 1">
            <li>{{ copy.nested }}</li>
          </ul>
        </li>
      </ul>

      <dl data-reading-definitions>
        <template v-for="term in copy.terms" :key="term[0]">
          <dt>{{ term[0] }}</dt>
          <dd>{{ term[1] }}</dd>
        </template>
      </dl>

      <UiSurface surface="none" class="playground-data-table-surface my-5 rounded-card p-4">
        <UiTable :caption="copy.tableCaption" :aria-label="copy.tableCaption" data-reading-table>
          <thead>
            <tr>
              <th
                v-for="(column, index) in copy.columns"
                :key="column"
                :class="{ 'whitespace-nowrap': index === 0 }"
              >
                {{ column }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in copy.rows" :key="row[0]">
              <td v-for="cell in row" :key="cell">{{ cell }}</td>
            </tr>
          </tbody>
        </UiTable>
      </UiSurface>

      <UiDisclosure :summary="copy.details" data-reading-disclosure>
        <p>{{ copy.detail }}</p>
      </UiDisclosure>

      <p>
        <a data-reading-surface-link href="#materials-surface">{{ copy.next }}</a>
      </p>
    </UiProse>
  </div>
</template>
