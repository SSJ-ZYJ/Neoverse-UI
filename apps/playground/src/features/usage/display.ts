import { type Locale, localized } from '../../content/locale.ts';
import type { Usage } from './usage';

export function displayUsage(locale: Locale) {
  const text = (en: string, zh: string) => localized(en, zh)[locale];

  const breadcrumbs = `const items = [
  { label: '${text('Home', '首页')}', href: '/' },
  { label: '${text('Account', '账户')}', current: true },
];`;

  const tabs = `const options = [
  { value: 'overview', label: '${text('Overview', '概览')}' },
  { value: 'activity', label: '${text('Activity', '动态')}' },
];`;

  const sections = `const sections = [
  { id: 'draft', label: '${text('Draft', '草稿')}' },
  { id: 'review', label: '${text('Review', '审核')}' },
];`;

  const details = `<UiDetailList>
  <div><dt>${text('Owner', '负责人')}</dt><dd>Maya Chen</dd></div>
  <div><dt>${text('Version', '版本')}</dt><dd>2.4.0</dd></div>
</UiDetailList>`;

  const prose = `<UiProse as="article">
  <h2>${text('Review a draft', '审核草稿')}</h2>
  <p>${text('Choose ', '选择')}<strong>${text('Share', '分享')}</strong>${text(' to invite a reviewer.', '来邀请审核人。')}</p>
</UiProse>`;

  const table = `<UiTable caption="${text('Project owners', '项目负责人')}">
  <thead>
    <tr><th scope="col">${text('Project', '项目')}</th><th scope="col">${text('Owner', '负责人')}</th></tr>
  </thead>
  <tbody>
    <tr><td>Atlas</td><td>Maya Chen</td></tr>
    <tr><td>Harbor</td><td>Sam Lee</td></tr>
  </tbody>
</UiTable>`;

  const disclosure = `<UiDisclosure summary="${text('Who can review this draft?', '谁可以审核这份草稿？')}">
  ${text('Only people you invite can read and comment on it.', '只有你邀请的人才能阅读和评论。')}
</UiDisclosure>`;

  const distribution = `const items = [
  { id: 'open', label: '${text('Open', '未解决')}', value: 8 },
  { id: 'closed', label: '${text('Closed', '已关闭')}', value: 12 },
];`;

  const timeline = `const events = [
  { id: 'draft', title: '${text('Draft saved', '草稿已保存')}', time: '09:30', dateTime: '09:30' },
  { id: 'review', title: '${text('Review requested', '已请求审核')}', time: '10:15', dateTime: '10:15' },
];`;

  const stepFlow = `const steps = [
  { id: 'draft', title: '${text('Draft', '草稿')}', status: 'complete' },
  { id: 'review', title: '${text('Review', '审核')}', status: 'current' },
  { id: 'publish', title: '${text('Publish', '发布')}', status: 'pending' },
] as const;`;

  const dataTable = `const columns = [
  { key: 'name', header: '${text('Project', '项目')}', sortable: true },
  { key: 'issues', header: '${text('Open issues', '未解决问题')}', sortable: true },
];
const rows = [
  { id: 'atlas', name: 'Atlas', issues: 8 },
  { id: 'harbor', name: 'Harbor', issues: 3 },
];`;

  const tree = `const files = [
  {
    id: 'docs',
    label: '${text('Docs', '文档')}',
    children: [
      { id: 'guide', label: 'Guide.md' },
      { id: 'notes', label: 'Notes.md' },
    ],
  },
];`;

  const carousel = `const slides = [
  { id: 'draft', label: '${text('Draft', '草稿')}', caption: '${text('Write a short summary.', '撰写简短摘要。')}' },
  { id: 'review', label: '${text('Review', '审核')}', caption: '${text('Invite a teammate to comment.', '邀请团队成员评论。')}' },
];`;

  /** Pair Vue and React examples for navigation and data display pages */
  return {
    'controls-breadcrumb': {
      imports: ['UiBreadcrumb'],
      vueSetup: breadcrumbs,
      reactSetup: breadcrumbs,
      vue: '<UiBreadcrumb :items="items" />',
      react: '<UiBreadcrumb items={items} />',
    },
    'controls-navigation-item': {
      imports: ['UiNavigationItem'],
      vue: `<UiNavigationItem label="${text('Home', '首页')}" href="/" active />`,
      react: `<UiNavigationItem label="${text('Home', '首页')}" href="/" active />`,
    },
    'data-display-tabs': {
      imports: ['UiTabs'],
      vueSetup: tabs,
      reactSetup: tabs,
      vue: `<UiTabs v-slot="{ value }" ariaLabel="${text('Project', '项目')}" :options="options">
  <p v-if="value === 'overview'">${text('Atlas has two reviewers.', 'Atlas 有两位审核人。')}</p>
  <p v-else>${text('Maya approved the draft.', 'Maya 已通过草稿审核。')}</p>
</UiTabs>`,
      react: `<UiTabs ariaLabel="${text('Project', '项目')}" options={options}>
  {value => value === 'overview'
    ? <p>${text('Atlas has two reviewers.', 'Atlas 有两位审核人。')}</p>
    : <p>${text('Maya approved the draft.', 'Maya 已通过草稿审核。')}</p>}
</UiTabs>`,
    },
    'data-display-pagination': {
      imports: ['UiPagination'],
      vueSetup: 'const page = ref(1);',
      reactSetup: 'const [page, setPage] = useState(1);',
      vue: `<UiPagination
  v-model:page="page"
  :total-pages="8"
  ariaLabel="${text('Search results', '搜索结果')}"
  previous-label="${text('Previous page', '上一页')}"
  next-label="${text('Next page', '下一页')}"
/>`,
      react: `<UiPagination
  page={page}
  onPageChange={setPage}
  totalPages={8}
  ariaLabel="${text('Search results', '搜索结果')}"
  previousLabel="${text('Previous page', '上一页')}"
  nextLabel="${text('Next page', '下一页')}"
/>`,
    },
    'dock-component': {
      imports: ['UiDock', 'UiNavigationItem'],
      vueSetup: `const active = ref('${text('Inbox', '收件箱')}');`,
      reactSetup: `const [active, setActive] = useState('${text('Inbox', '收件箱')}');`,
      vue: `<UiDock aria-label="${text('Mail', '邮件')}">
  <UiNavigationItem
    v-for="folder in ['${text('Inbox', '收件箱')}', '${text('Sent', '已发送')}', '${text('Drafts', '草稿箱')}']"
    :key="folder"
    as="button"
    :label="folder"
    :active="active === folder"
    @click="active = folder"
  />
</UiDock>`,
      react: `<UiDock aria-label="${text('Mail', '邮件')}">
  {['${text('Inbox', '收件箱')}', '${text('Sent', '已发送')}', '${text('Drafts', '草稿箱')}'].map(folder => (
    <UiNavigationItem
      key={folder}
      as="button"
      label={folder}
      active={active === folder}
      onClick={() => setActive(folder)}
    />
  ))}
</UiDock>`,
    },
    'navigation-toc': {
      imports: ['UiTableOfContents'],
      vueSetup: sections,
      reactSetup: sections,
      vue: `<UiTableOfContents ariaLabel="${text('On this page', '本页目录')}" :items="sections" />
<h2 id="draft">${text('Draft', '草稿')}</h2>
<p>${text('Summarize your changes.', '概述你的改动。')}</p>
<h2 id="review">${text('Review', '审核')}</h2>
<p>${text('Ask a teammate for feedback.', '邀请团队成员提供反馈。')}</p>`,
      react: `<>
  <UiTableOfContents ariaLabel="${text('On this page', '本页目录')}" items={sections} />
  <h2 id="draft">${text('Draft', '草稿')}</h2>
  <p>${text('Summarize your changes.', '概述你的改动。')}</p>
  <h2 id="review">${text('Review', '审核')}</h2>
  <p>${text('Ask a teammate for feedback.', '邀请团队成员提供反馈。')}</p>
</>`,
    },
    'navigation-sidebar': {
      imports: ['UiSidebar', 'UiNavigationItem'],
      vueSetup: `const collapsed = ref(false);
const active = ref('${text('Projects', '项目')}');`,
      reactSetup: `const [collapsed, setCollapsed] = useState(false);
const [active, setActive] = useState('${text('Projects', '项目')}');`,
      vue: `<UiSidebar v-model:collapsed="collapsed" aria-label="${text('Workspace', '工作台')}">
  <UiNavigationItem
    v-for="page in ['${text('Projects', '项目')}', '${text('Team', '团队')}']"
    :key="page"
    as="button"
    :label="page"
    :compact="collapsed"
    :active="active === page"
    @click="active = page"
  >
    <template #icon>{{ page.charAt(0) }}</template>
  </UiNavigationItem>
</UiSidebar>`,
      react: `<UiSidebar
  ariaLabel="${text('Workspace', '工作台')}"
  collapsed={collapsed}
  onCollapsedChange={setCollapsed}
>
  {['${text('Projects', '项目')}', '${text('Team', '团队')}'].map(page => (
    <UiNavigationItem
      key={page}
      as="button"
      label={page}
      icon={page.charAt(0)}
      compact={collapsed}
      active={active === page}
      onClick={() => setActive(page)}
    />
  ))}
</UiSidebar>`,
    },
    'data-display-avatar': {
      imports: ['UiAvatar'],
      vue: '<UiAvatar name="Maya Chen" size="lg" />',
      react: '<UiAvatar name="Maya Chen" size="lg" />',
    },
    'data-display-profile-card': {
      imports: ['UiProfileCard', 'UiBadge'],
      vue: `<UiProfileCard name="Maya Chen" subtitle="${text('Product designer', '产品设计师')}">
  <template #status><UiBadge variant="success">${text('Available', '在线')}</UiBadge></template>
</UiProfileCard>`,
      react: `<UiProfileCard
  name="Maya Chen"
  subtitle="${text('Product designer', '产品设计师')}"
  status={<UiBadge variant="success">${text('Available', '在线')}</UiBadge>}
/>`,
    },
    'data-display-detail-list': {
      imports: ['UiDetailList'],
      vue: details,
      react: details,
    },
    'data-display-prose': {
      imports: ['UiProse'],
      vue: prose,
      react: prose,
    },
    'data-display-table': {
      imports: ['UiTable'],
      vue: table,
      react: table,
    },
    'data-display-disclosure': {
      imports: ['UiDisclosure'],
      vue: disclosure,
      react: disclosure,
    },
    'data-display-empty-state': {
      imports: ['UiEmptyState'],
      vue: `<UiEmptyState title="${text('No results', '无结果')}" description="${text('Try fewer filters.', '请尝试减少筛选条件。')}" />`,
      react: `<UiEmptyState title="${text('No results', '无结果')}" description="${text('Try fewer filters.', '请尝试减少筛选条件。')}" />`,
    },
    'data-display-stat-card': {
      imports: ['UiStatCard'],
      vue: `<UiStatCard label="${text('Response time', '响应时间')}" :value="128" unit="ms" trend="${text('Down 12%', '下降 12%')}" />`,
      react: `<UiStatCard label="${text('Response time', '响应时间')}" value={128} unit="ms" trend="${text('Down 12%', '下降 12%')}" />`,
    },
    'data-display-distribution': {
      imports: ['UiDistribution'],
      vueSetup: distribution,
      reactSetup: distribution,
      vue: `<UiDistribution label="${text('Issues', '问题')}" :items="items" style="width: 100%" />`,
      react: `<UiDistribution label="${text('Issues', '问题')}" items={items} style={{ width: '100%' }} />`,
    },
    'data-display-timeline': {
      imports: ['UiTimeline'],
      vueSetup: timeline,
      reactSetup: timeline,
      vue: `<UiTimeline aria-label="${text('Draft history', '草稿历史')}" :items="events" />`,
      react: `<UiTimeline ariaLabel="${text('Draft history', '草稿历史')}" items={events} />`,
    },
    'data-display-step-flow': {
      imports: ['UiStepFlow'],
      vueSetup: stepFlow,
      reactSetup: stepFlow,
      vue: `<UiStepFlow aria-label="${text('Publication', '发布流程')}" :items="steps" style="width: 100%" />`,
      react: `<UiStepFlow ariaLabel="${text('Publication', '发布流程')}" items={steps} style={{ width: '100%' }} />`,
    },
    'data-display-data-table': {
      imports: ['UiDataTable'],
      vueSetup: dataTable,
      reactSetup: dataTable,
      vue: `<UiDataTable
  caption="${text('Projects', '项目')}"
  row-key="id"
  :columns="columns"
  :rows="rows"
  selectable
/>`,
      react: `<UiDataTable
  caption="${text('Projects', '项目')}"
  rowKey="id"
  columns={columns}
  rows={rows}
  selectable
/>`,
    },
    'data-display-tree': {
      imports: ['UiTree'],
      vueSetup: tree,
      reactSetup: tree,
      vue: `<UiTree aria-label="${text('Files', '文件')}" :items="files" :default-expanded-ids="['docs']" />`,
      react: `<UiTree ariaLabel="${text('Files', '文件')}" items={files} defaultExpandedIds={['docs']} />`,
    },
    'data-display-carousel': {
      imports: ['UiCarousel'],
      vueSetup: carousel,
      reactSetup: carousel,
      vue: `<UiCarousel ariaLabel="${text('Writing tips', '写作建议')}" :items="slides">
  <template #slide="{ item }">
    <h3>{{ item.label }}</h3>
    <p>{{ item.caption }}</p>
  </template>
</UiCarousel>`,
      react: `<UiCarousel
  ariaLabel="${text('Writing tips', '写作建议')}"
  items={slides}
  renderSlide={item => (
    <>
      <h3>{item.label}</h3>
      <p>{item.caption}</p>
    </>
  )}
/>`,
    },
  } as const satisfies Record<string, Usage>;
}
