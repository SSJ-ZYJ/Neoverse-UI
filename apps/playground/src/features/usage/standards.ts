import { type Locale, localized } from '../../content/locale.ts';
import { materialSegments } from '../../runtime/preference-segments.ts';
import type { StandardId } from '../site/design-standards';
import type { Usage } from './usage';

export function standardUsage(locale: Locale) {
  const text = (en: string, zh: string) => localized(en, zh)[locale];
  const materials = `const options = [
${materialSegments(locale)
  .map(({ value, label }) => `  { value: '${value}', label: '${label}' },`)
  .join('\n')}
];`;
  const article = `<UiProse as="article">
  <small>${text('Field notes · 3 min read', '设计笔记 · 阅读约 3 分钟')}</small>
  <h2>${text('Designing for a long read', '为长篇阅读设计版面')}</h2>
  <p>${text('Keep the next line easy to find. Use ', '让视线更容易找到下一行。使用 ')}<code>UiProse</code>${text(' to set a consistent reading rhythm.', ' 统一正文的行高与段落间距。')}</p>
</UiProse>`;
  const readingList = `<h3>${text('Reading list', '阅读清单')}</h3>
<UiDisclosure summary="${text('Where are saved articles kept?', '收藏的文章在哪里？')}">
  ${text('Open your library and choose Saved to continue reading.', '进入个人书架，选择「已收藏」即可继续阅读。')}
</UiDisclosure>
<p>${text('Saved articles are available offline.', '已收藏的文章支持离线阅读。')}</p>`;
  const heading = `<h3>${text('Reading preferences', '阅读偏好')}</h3>`;
  const reminders = text('Notify me about new articles', '新文章提醒');
  const links = (
    attr: string,
  ) => `<p>${text('See the ', '在')}<a ${attr}="ui-hover-underline" href="#/view/foundation-prose">${text('reading example', '阅读示例')}</a>${text(' for a full article.', '中查看完整文章。')}</p>
<UiAction size="sm" href="#/view/forms-switch" variant="secondary">${text('View Switch', '查看开关组件')}</UiAction>`;
  const published = (yes: string, no: string) => `published ? '${yes}' : '${no}'`;
  const badge = published(text('Published', '已发布'), text('Draft', '草稿'));
  const note = published(
    text('Visible to readers.', '读者现在可以查看。'),
    text('Only editors can read this draft.', '目前仅编辑者可见。'),
  );
  const action = published(
    text('Revert to draft', '撤回为草稿'),
    text('Publish draft', '发布草稿'),
  );
  const title = `<h3>${text('Release notes', '版本说明')}</h3>`;
  const narrow = text('Narrow form', '收窄表单');
  const project = text('Project name', '项目名称');
  const version = text('Version', '版本号');
  const toolbar = `<h3>${text('Floating toolbar', '悬浮工具栏')}</h3>`;
  const material = text('Material', '材质');
  const checklist = `<h3>${text('Review checklist', '发布检查')}</h3>`;
  const confirm = text('All images have alternative text', '图片均已添加替代文本');
  const complete = text('Complete review', '完成检查');
  const status = `completed ? '${text('Reviewed', '已检查')}' : '${text('Pending', '待检查')}'`;

  function panel(example: Usage, scope = false): Usage {
    const wrap = (body: string, react: boolean) => {
      const binding = scope
        ? react
          ? ' data-neoverse-material={surface}'
          : ' :data-neoverse-material="surface"'
        : '';
      const style = react
        ? `style={{ display: 'grid', gap: '1rem', padding: '1rem', borderRadius: 'var(--neoverse-radius-card)' }}`
        : 'style="display: grid; gap: 1rem; padding: 1rem; border-radius: var(--neoverse-radius-card)"';
      return `<UiSurface surface="auto" data-neoverse-surface-hover="static"${binding}
  ${style}>
${body.replace(/^(.+)$/gm, '  $1')}
</UiSurface>`;
    };
    return {
      ...example,
      imports: ['UiSurface', ...example.imports],
      vue: wrap(example.vue, false),
      react: wrap(example.react, true),
    };
  }

  return {
    interaction: panel({
      imports: ['UiSwitch', 'UiAction'],
      vueSetup: 'const reminders = ref(true);',
      vue: `${heading}
<UiSwitch v-model="reminders">${reminders}</UiSwitch>
${links('class')}`,
      reactSetup: 'const [reminders, setReminders] = useState(true);',
      react: `${heading}
<UiSwitch checked={reminders} onCheckedChange={setReminders}>${reminders}</UiSwitch>
${links('className')}`,
    }),
    color: panel({
      imports: ['UiBadge', 'UiButton'],
      vueSetup: 'const published = ref(false);',
      vue: `${title}
<span role="status">
  <UiBadge :variant="published ? 'success' : 'warning'">{{ ${badge} }}</UiBadge>
</span>
<p>{{ ${note} }}</p>
<UiButton size="sm" :variant="published ? 'secondary' : 'primary'" @click="published = !published">
  {{ ${action} }}
</UiButton>`,
      reactSetup: 'const [published, setPublished] = useState(false);',
      react: `${title}
<span role="status">
  <UiBadge variant={published ? 'success' : 'warning'}>{${badge}}</UiBadge>
</span>
<p>{${note}}</p>
<UiButton size="sm" variant={published ? 'secondary' : 'primary'} onClick={() => setPublished(!published)}>
  {${action}}
</UiButton>`,
    }),
    typography: panel({ imports: ['UiProse'], vue: article, react: article }),
    layout: panel({
      imports: ['UiGrid', 'UiInput', 'UiSwitch'],
      vueSetup: `const compact = ref(false);
const name = ref('Aurora');
const version = ref('1.0');`,
      vue: `<UiSwitch v-model="compact">${narrow}</UiSwitch>
<UiGrid min-column-width="7rem" :gap="3" :style="{ maxWidth: compact ? '13rem' : '25rem' }">
  <label>${project}<UiInput v-model="name" /></label>
  <label>${version}<UiInput v-model="version" /></label>
</UiGrid>`,
      reactSetup: `const [compact, setCompact] = useState(false);
const [name, setName] = useState('Aurora');
const [version, setVersion] = useState('1.0');`,
      react: `<UiSwitch checked={compact} onCheckedChange={setCompact}>${narrow}</UiSwitch>
<UiGrid minColumnWidth="7rem" gap={3} style={{ maxWidth: compact ? '13rem' : '25rem' }}>
  <label>${project}<UiInput value={name} onChange={event => setName(event.currentTarget.value)} /></label>
  <label>${version}<UiInput value={version} onChange={event => setVersion(event.currentTarget.value)} /></label>
</UiGrid>`,
    }),
    materials: panel(
      {
        imports: ['UiSegmentedControl'],
        vueSetup: `${materials}
const surface = defineModel<string>({ default: 'glass' });`,
        vue: `${toolbar}
<UiSegmentedControl size="sm" v-model="surface" aria-label="${material}" :options="options" />`,
        reactSetup: `${materials}
const [surface, setSurface] = useState('glass');`,
        react: `${toolbar}
<UiSegmentedControl size="sm" value={surface} onValueChange={setSurface} ariaLabel="${material}" options={options} />`,
      },
      true,
    ),
    motion: panel({ imports: ['UiDisclosure'], vue: readingList, react: readingList }),
    accessibility: panel({
      imports: ['UiCheckbox', 'UiButton'],
      vueSetup: `const confirmed = ref(false);
const completed = ref(false);`,
      vue: `${checklist}
<UiCheckbox v-model="confirmed" @update:model-value="completed = false">
  ${confirm}
</UiCheckbox>
<UiButton size="sm" :disabled="!confirmed || completed" @click="completed = true">${complete}</UiButton>
<span role="status">{{ ${status} }}</span>`,
      reactSetup: `const [confirmed, setConfirmed] = useState(false);
const [completed, setCompleted] = useState(false);`,
      react: `${checklist}
<UiCheckbox checked={confirmed} onCheckedChange={value => {
  setConfirmed(value);
  setCompleted(false);
}}>${confirm}</UiCheckbox>
<UiButton size="sm" disabled={!confirmed || completed} onClick={() => setCompleted(true)}>${complete}</UiButton>
<span role="status">{${status}}</span>`,
    }),
  } satisfies Record<StandardId, Usage>;
}
