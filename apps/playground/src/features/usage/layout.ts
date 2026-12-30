import { type Locale, localized } from '../../content/locale.ts';
import type { Usage } from './usage';

export function layoutUsage(locale: Locale) {
  const text = (en: string, zh: string) => localized(en, zh)[locale];

  const surface = `<UiSurface as="aside" surface="glass-elevated">
  <p>${text('Next train: 10:45 from platform 2.', '下一班列车于 10:45 从 2 号站台发车。')}</p>
</UiSurface>`;

  const card = `<UiCard as="article" surface="auto">
  <h2>${text('Riverside trail', '河滨步道')}</h2>
  <p>${text('4.2 miles · 90 minutes', '全长 4.2 英里 · 90 分钟')}</p>
</UiCard>`;

  const variants = `const variants = [
  { language: 'js', label: 'JavaScript', code: 'const total = 42;' },
  { language: 'ts', label: 'TypeScript', code: 'const total: number = 42;' },
];`;

  const divider = `<UiDivider variant="dashed" label="${text('Earlier messages', '较早的消息')}" align="start" />`;
  const action = `<UiAction href="https://developer.mozilla.org/">${text('Read MDN Web Docs', '阅读 MDN Web 文档')}</UiAction>`;

  /** Show how to compose layouts, surfaces, actions, content, terminals and motion in both adapters */
  return {
    'materials-surface': {
      imports: ['UiSurface'],
      vue: surface,
      react: surface,
    },
    'card-card': {
      imports: ['UiCard'],
      vue: card,
      react: card,
    },
    'controls-surface': {
      imports: ['UiControlSurface', 'UiButton'],
      vueSetup: 'const quantity = ref(1);',
      reactSetup: `const [quantity, setQuantity] = useState(1);`,
      vue: `<UiControlSurface role="group" aria-label="${text('Quantity', '数量')}">
  <UiButton variant="ghost" :disabled="quantity === 0" @click="quantity--">${text('Remove', '减少')}</UiButton>
  <UiButton variant="ghost" @click="quantity++">${text('Add', '增加')}</UiButton>
  <template #trailing><output>${text('Items: ', '数量：')}{{ quantity }}</output></template>
</UiControlSurface>`,
      react: `<UiControlSurface
  role="group"
  aria-label="${text('Quantity', '数量')}"
  trailing={<output>${text('Items: ', '数量：')}{quantity}</output>}
>
  <UiButton variant="ghost" disabled={quantity === 0} onClick={() => setQuantity(n => n - 1)}>
    ${text('Remove', '减少')}
  </UiButton>
  <UiButton variant="ghost" onClick={() => setQuantity(n => n + 1)}>${text('Add', '增加')}</UiButton>
</UiControlSurface>`,
    },
    'scrollbar-component': {
      imports: ['UiScrollbar'],
      vueSetup: 'const viewport = ref<HTMLElement | null>(null);',
      reactSetup: 'const [viewport, setViewport] = useState<HTMLElement | null>(null);',
      vue: `<div style="position: relative; width: 100%">
  <section ref="viewport" tabindex="0" aria-label="${text('Contents', '目录')}"
    style="max-height: 12rem; overflow: auto">
    <ol style="min-width: 125%">
      <li v-for="chapter in 24" :key="chapter" style="display: flex; justify-content: space-between">
        <span>${text('Chapter ', '章节 ')}{{ chapter }}</span><span>${text('Page ', '页码 ')}{{ chapter * 3 }}</span>
      </li>
    </ol>
  </section>
  <UiScrollbar :target="viewport" orientation="both" />
</div>`,
      react: `<div style={{ position: 'relative', width: '100%' }}>
  <section ref={setViewport} tabIndex={0} aria-label="${text('Contents', '目录')}"
    style={{ maxHeight: '12rem', overflow: 'auto' }}>
    <ol style={{ minWidth: '125%' }}>
      {Array.from({ length: 24 }, (_, index) => (
        <li key={index} style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>${text('Chapter ', '章节 ')}{index + 1}</span><span>${text('Page ', '页码 ')}{(index + 1) * 3}</span>
        </li>
      ))}
    </ol>
  </section>
  <UiScrollbar target={viewport} orientation="both" />
</div>`,
    },
    'surfaces-scroll-area': {
      imports: ['UiScrollArea'],
      vue: `<UiScrollArea max-height="12rem">
  <template #header>${text('Track list', '曲目列表')}</template>
  <p v-for="track in 24" :key="track">${text('Track ', '曲目 ')}{{ track }}</p>
</UiScrollArea>`,
      react: `<UiScrollArea maxHeight="12rem" header="${text('Track list', '曲目列表')}">
  {Array.from({ length: 24 }, (_, index) => <p key={index}>${text('Track ', '曲目 ')}{index + 1}</p>)}
</UiScrollArea>`,
    },
    'content-code-block': {
      imports: ['UiCodeBlock'],
      vueSetup: variants,
      reactSetup: variants,
      vue: `<UiCodeBlock title="${text('Total', '合计')}" :variants="variants" show-line-numbers copyable />`,
      react: `<UiCodeBlock title="${text('Total', '合计')}" variants={variants} showLineNumbers copyable />`,
    },
    'content-callout': {
      imports: ['UiProse'],
      vue: `<UiProse>
  <div class="markdown-alert markdown-alert-tip">
    <p class="markdown-alert-title">${text('Tip', '提示')}</p>
    <p>${text('Press ', '按下 ')}<kbd>Tab</kbd>${text(' to move to the next field.', ' 移至下一个字段。')}</p>
  </div>
</UiProse>`,
      react: `<UiProse>
  <div className="markdown-alert markdown-alert-tip">
    <p className="markdown-alert-title">${text('Tip', '提示')}</p>
    <p>${text('Press ', '按下 ')}<kbd>Tab</kbd>${text(' to move to the next field.', ' 移至下一个字段。')}</p>
  </div>
</UiProse>`,
    },
    'content-divider': {
      imports: ['UiDivider'],
      vue: divider,
      react: divider,
    },
    'terminal-composition': {
      imports: [
        'UiTerminalSurface',
        'UiTerminalTranscript',
        'UiTerminalLine',
        'UiTerminalEcho',
        'UiTerminalPrompt',
      ],
      vueSetup: `const message = ref('');
const lines = ref<string[]>([]);

function submit() {
  if (!message.value.trim()) return;
  lines.value.push(message.value);
  message.value = '';
}`,
      reactSetup: `const [message, setMessage] = useState('');
const [lines, setLines] = useState<string[]>([]);

function submit() {
  if (!message.trim()) return;
  setLines(previous => [...previous, message]);
  setMessage('');
}`,
      vue: `<UiTerminalSurface title="${text('Echo log', '回显日志')}" titlebar="auto">
  <UiTerminalTranscript label="${text('Messages', '消息列表')}">
    <UiTerminalLine tone="muted" text="${text('Type a message and press Enter.', '输入消息后按回车键。')}" />
    <UiTerminalEcho v-for="(line, index) in lines" :key="index" :text="line" />
  </UiTerminalTranscript>
  <form @submit.prevent="submit">
    <UiTerminalPrompt v-model="message" label="${text('Message', '消息')}" />
  </form>
</UiTerminalSurface>`,
      react: `<UiTerminalSurface title="${text('Echo log', '回显日志')}" titlebar="auto">
  <UiTerminalTranscript label="${text('Messages', '消息列表')}">
    <UiTerminalLine tone="muted" text="${text('Type a message and press Enter.', '输入消息后按回车键。')}" />
    {lines.map((line, index) => <UiTerminalEcho key={index} text={line} />)}
  </UiTerminalTranscript>
  <form onSubmit={event => { event.preventDefault(); submit(); }}>
    <UiTerminalPrompt label="${text('Message', '消息')}" value={message} onValueChange={setMessage} />
  </form>
</UiTerminalSurface>`,
    },
    'controls-button': {
      imports: ['UiButton'],
      vueSetup: 'const count = ref(0);',
      reactSetup: 'const [count, setCount] = useState(0);',
      vue: `<div style="display: grid; justify-items: center; gap: 0.75rem">
  <UiButton @click="count++">${text('Run example', '运行示例')}</UiButton>
  <output>${text('Activations:', '触发次数：')} {{ count }}</output>
</div>`,
      react: `<div style={{ display: 'grid', justifyItems: 'center', gap: '0.75rem' }}>
  <UiButton onClick={() => setCount(n => n + 1)}>${text('Run example', '运行示例')}</UiButton>
  <output>${text('Activations:', '触发次数：')} {count}</output>
</div>`,
    },
    'controls-icon-button': {
      imports: ['UiIconButton'],
      vueSetup: 'const saved = ref(false);',
      reactSetup: 'const [saved, setSaved] = useState(false);',
      vue: `<UiIconButton label="${text('Bookmark', '收藏')}" :aria-pressed="saved" @click="saved = !saved">
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M6 3h12v18l-6-4-6 4Z" stroke="currentColor" :fill="saved ? 'currentColor' : 'none'" />
  </svg>
</UiIconButton>`,
      react: `<UiIconButton label="${text('Bookmark', '收藏')}" aria-pressed={saved} onClick={() => setSaved(value => !value)}>
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M6 3h12v18l-6-4-6 4Z" stroke="currentColor" fill={saved ? 'currentColor' : 'none'} />
  </svg>
</UiIconButton>`,
    },
    'controls-action': {
      imports: ['UiAction'],
      vue: action,
      react: action,
    },
    'layout-primitives': {
      imports: ['UiContainer', 'UiGrid', 'UiGridItem', 'UiStack'],
      vue: `<UiContainer width="wide">
  <UiGrid :columns="{ base: 1, md: 3 }" :gap="4">
    <UiGridItem :col-span="{ base: 1, md: 2 }">
      <UiStack :gap="2">
        <h2>${text('Lake trail', '环湖步道')}</h2>
        <p>${text('Start at the north gate.', '从北门出发。')}</p>
      </UiStack>
    </UiGridItem>
    <UiGridItem>${text('Distance: 6 miles', '全长 6 英里')}</UiGridItem>
  </UiGrid>
</UiContainer>`,
      react: `<UiContainer width="wide">
  <UiGrid columns={{ base: 1, md: 3 }} gap={4}>
    <UiGridItem colSpan={{ base: 1, md: 2 }}>
      <UiStack gap={2}>
        <h2>${text('Lake trail', '环湖步道')}</h2>
        <p>${text('Start at the north gate.', '从北门出发。')}</p>
      </UiStack>
    </UiGridItem>
    <UiGridItem>${text('Distance: 6 miles', '全长 6 英里')}</UiGridItem>
  </UiGrid>
</UiContainer>`,
    },
    'layout-app-shell': {
      imports: ['UiAppShell'],
      vue: `<UiAppShell :aside-placement="{ lg: 'stack', xl: 'side' }">
  <template #header>${text('Notebook', '笔记本')}</template>
  <template #sidebar>${text('Drafts', '草稿')}</template>
  <section><label>${text('Note', '笔记')} <textarea /></label></section>
  <template #aside>${text('Only you can see this draft.', '此草稿仅自己可见。')}</template>
</UiAppShell>`,
      react: `<UiAppShell
  header="${text('Notebook', '笔记本')}"
  sidebar="${text('Drafts', '草稿')}"
  aside="${text('Only you can see this draft.', '此草稿仅自己可见。')}"
  asidePlacement={{ lg: 'stack', xl: 'side' }}
>
  <section><label>${text('Note', '笔记')} <textarea /></label></section>
</UiAppShell>`,
    },
    'layout-split-pane': {
      imports: ['UiSplitPane'],
      vue: `<UiSplitPane :default-size="35" :min-primary="20" stack-below="md" aria-label="${text('Resize inbox', '调整收件箱宽度')}">
  <template #primary>${text('Inbox', '收件箱')}</template>
  <template #secondary>${text('Your tickets are ready.', '你的车票已准备好。')}</template>
</UiSplitPane>`,
      react: `<UiSplitPane
  defaultSize={35}
  minPrimary={20}
  stackBelow="md"
  ariaLabel="${text('Resize inbox', '调整收件箱宽度')}"
  primary="${text('Inbox', '收件箱')}"
  secondary="${text('Your tickets are ready.', '你的车票已准备好。')}"
/>`,
    },
    'layout-container-query': {
      imports: ['UiContainer', 'UiGrid', 'UiStack'],
      vue: `<UiContainer width="full" query-scope>
  <UiGrid responsive-to="container" :columns="{ base: 1, md: 2 }" :gap="3">
    <UiStack responsive-to="container" :direction="{ base: 'column', md: 'row' }" :gap="2">
      <strong>${text('Departure', '出发时间')}</strong>
      <span>09:30</span>
    </UiStack>
    <span>${text('Platform 2', '2 号站台')}</span>
  </UiGrid>
</UiContainer>`,
      react: `<UiContainer width="full" queryScope>
  <UiGrid responsiveTo="container" columns={{ base: 1, md: 2 }} gap={3}>
    <UiStack responsiveTo="container" direction={{ base: 'column', md: 'row' }} gap={2}>
      <strong>${text('Departure', '出发时间')}</strong>
      <span>09:30</span>
    </UiStack>
    <span>${text('Platform 2', '2 号站台')}</span>
  </UiGrid>
</UiContainer>`,
    },
    'foundation-motion-presence': {
      imports: ['UiPresence', 'UiButton'],
      vueSetup: 'const visible = ref(true);',
      reactSetup: 'const [visible, setVisible] = useState(true);',
      vue: `<UiButton :aria-expanded="visible" @click="visible = !visible">${text('Preview', '预览')}</UiButton>
<UiPresence :show="visible" variant="fade">
  <p>${text('Morning train to Brighton', '前往布莱顿的早班列车')}</p>
</UiPresence>`,
      react: `<>
  <UiButton aria-expanded={visible} onClick={() => setVisible(value => !value)}>${text('Preview', '预览')}</UiButton>
  <UiPresence show={visible} variant="fade">
    <p>${text('Morning train to Brighton', '前往布莱顿的早班列车')}</p>
  </UiPresence>
</>`,
    },
    'foundation-motion-declarative': {
      imports: ['UiReveal', 'UiStagger', 'UiCollapse', 'UiButton'],
      vueSetup: 'const open = ref(true);',
      reactSetup: 'const [open, setOpen] = useState(true);',
      vue: `<UiReveal variant="rise">
  <UiButton :aria-expanded="open" @click="open = !open">${text('Packing list', '行李清单')}</UiButton>
  <UiCollapse :open="open">
    <UiStagger as="ul" :step="60">
      <li>${text('Water bottle', '水壶')}</li>
      <li>${text('Trail map', '路线图')}</li>
      <li>${text('Rain jacket', '雨衣')}</li>
    </UiStagger>
  </UiCollapse>
</UiReveal>`,
      react: `<UiReveal variant="rise">
  <UiButton aria-expanded={open} onClick={() => setOpen(value => !value)}>${text('Packing list', '行李清单')}</UiButton>
  <UiCollapse open={open}>
    <UiStagger as="ul" step={60}>
      <li>${text('Water bottle', '水壶')}</li>
      <li>${text('Trail map', '路线图')}</li>
      <li>${text('Rain jacket', '雨衣')}</li>
    </UiStagger>
  </UiCollapse>
</UiReveal>`,
    },
  } as const satisfies Record<string, Usage>;
}
