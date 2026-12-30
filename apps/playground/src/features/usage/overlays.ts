import { type Locale, localized } from '../../content/locale.ts';
import type { Usage } from './usage';

export function overlayUsage(locale: Locale) {
  const text = (en: string, zh: string) => localized(en, zh)[locale];

  const frequencyItems = `const items = [
  { id: 'daily', label: '${text('Daily', '每天')}' },
  { id: 'weekly', label: '${text('Weekly', '每周')}' },
];`;

  const statusCommands = `const items = [
  { id: 'available', label: '${text('Available', '在线')}' },
  { id: 'busy', label: '${text('Busy', '忙碌')}' },
  { id: 'away', label: '${text('Away', '离开')}' },
];`;

  const previewImage = `const src = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">' +
    '<rect width="600" height="360" fill="peachpuff"/>' +
    '<circle cx="400" cy="150" r="70" fill="coral"/>' +
    '<path d="M0 320L200 100L360 260L480 180L600 300V360H0Z" fill="teal"/>' +
  '</svg>'
);`;

  const tooltipSetup = 'const { triggerProps, tooltipProps } = useAnchoredTooltip();';

  /** Show how to trigger overlays and present feedback in both adapters */
  return {
    'overlays-popover': {
      imports: ['UiPopover'],
      vue: `<UiPopover ariaLabel="${text('Sharing permissions', '共享权限')}">
  <template #trigger>${text('Who has access?', '谁可以访问？')}</template>
  ${text('Only invited teammates can view this file.', '只有受邀的团队成员才能查看此文件。')}
</UiPopover>`,
      react: `<UiPopover trigger="${text('Who has access?', '谁可以访问？')}" ariaLabel="${text('Sharing permissions', '共享权限')}">
  ${text('Only invited teammates can view this file.', '只有受邀的团队成员才能查看此文件。')}
</UiPopover>`,
    },
    'overlays-dropdown-menu': {
      imports: ['UiDropdownMenu'],
      vueSetup: `${frequencyItems}
const frequency = ref('daily');`,
      reactSetup: `${frequencyItems}
const [frequency, setFrequency] = useState('daily');`,
      vue: `<UiDropdownMenu
  ariaLabel="${text('Email frequency', '邮件频率')}"
  :items="items"
  @select="frequency = $event.id"
>
  <template #trigger>${text('Email me ', '邮件提醒：')}{{ frequency }}</template>
</UiDropdownMenu>`,
      react: `<UiDropdownMenu
  trigger={\`${text('Email me ', '邮件提醒：')}\${frequency}\`}
  ariaLabel="${text('Email frequency', '邮件频率')}"
  items={items}
  onSelect={(item) => setFrequency(item.id)}
/>`,
    },
    'overlays-context-menu': {
      imports: ['UiButton', 'UiContextMenu'],
      vueSetup: `const open = ref(false);
const pinned = ref(false);
const point = ref({ x: 0, y: 0 });

function showMenu(event: MouseEvent) {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  if (event.clientX || event.clientY) {
    point.value = { x: event.clientX, y: event.clientY };
  } else {
    const { left, bottom } = event.currentTarget.getBoundingClientRect();
    point.value = { x: left, y: bottom };
  }
  open.value = true;
}`,
      reactSetup: `const [open, setOpen] = useState(false);
const [pinned, setPinned] = useState(false);
const [point, setPoint] = useState({ x: 0, y: 0 });

function showMenu(event: React.MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
  if (event.clientX || event.clientY) {
    setPoint({ x: event.clientX, y: event.clientY });
  } else {
    const { left, bottom } = event.currentTarget.getBoundingClientRect();
    setPoint({ x: left, y: bottom });
  }
  setOpen(true);
}`,
      vue: `<UiButton aria-haspopup="menu" @click="showMenu" @contextmenu.prevent="showMenu">
  {{ pinned ? '${text('Pinned note', '置顶笔记')}' : '${text('Note', '笔记')}' }}${text(' options', '选项')}
</UiButton>
<UiContextMenu
  v-model:open="open"
  ariaLabel="${text('Note options', '笔记选项')}"
  :point="point"
  :entries="[{ id: 'pin', label: pinned ? '${text('Unpin note', '取消置顶')}' : '${text('Pin note', '置顶笔记')}' }]"
  @select="pinned = !pinned"
/>`,
      react: `<>
  <UiButton aria-haspopup="menu" onClick={showMenu} onContextMenu={showMenu}>
    {pinned ? '${text('Pinned note', '置顶笔记')}' : '${text('Note', '笔记')}'}${text(' options', '选项')}
  </UiButton>
  <UiContextMenu
    open={open}
    onOpenChange={setOpen}
    ariaLabel="${text('Note options', '笔记选项')}"
    point={point}
    entries={[{ id: 'pin', label: pinned ? '${text('Unpin note', '取消置顶')}' : '${text('Pin note', '置顶笔记')}' }]}
    onSelect={() => setPinned(!pinned)}
  />
</>`,
    },
    'overlays-hover-card': {
      imports: ['UiHoverCard'],
      vue: `<UiHoverCard ariaLabel="${text('Author profile', '作者资料')}">
  <template #trigger>Alex Rivera</template>
  ${text('Product designer based in Lisbon.', '常驻里斯本的产品设计师。')}
</UiHoverCard>`,
      react: `<UiHoverCard trigger="Alex Rivera" ariaLabel="${text('Author profile', '作者资料')}">
  ${text('Product designer based in Lisbon.', '常驻里斯本的产品设计师。')}
</UiHoverCard>`,
    },
    'overlays-image-preview': {
      imports: ['UiButton', 'UiImagePreview'],
      vueSetup: `${previewImage}
const open = ref(false);`,
      reactSetup: `${previewImage}
const [open, setOpen] = useState(false);`,
      vue: `<UiButton @click="open = true">${text('Preview image', '预览图片')}</UiButton>
<UiImagePreview v-model:open="open" :src="src" alt="${text('Sunset over teal peaks', '青色山峰上的落日')}" />`,
      react: `<>
  <UiButton onClick={() => setOpen(true)}>${text('Preview image', '预览图片')}</UiButton>
  <UiImagePreview
    open={open}
    onOpenChange={setOpen}
    src={src}
    alt="${text('Sunset over teal peaks', '青色山峰上的落日')}"
  />
</>`,
    },
    'overlays-command': {
      imports: ['UiButton', 'UiCommand'],
      vueSetup: `${statusCommands}
const open = ref(false);
const status = ref('${text('Available', '在线')}');`,
      reactSetup: `${statusCommands}
const [open, setOpen] = useState(false);
const [status, setStatus] = useState('${text('Available', '在线')}');`,
      vue: `<UiButton @click="open = true">${text('Status: ', '状态：')}{{ status }}</UiButton>
<UiCommand
  v-model:open="open"
  :items="items"
  placeholder="${text('Set your status', '设置你的状态')}"
  @select="status = $event.label"
/>`,
      react: `<>
  <UiButton onClick={() => setOpen(true)}>${text('Status: ', '状态：')}{status}</UiButton>
  <UiCommand
    open={open}
    onOpenChange={setOpen}
    items={items}
    placeholder="${text('Set your status', '设置你的状态')}"
    onSelect={(item) => setStatus(item.label)}
  />
</>`,
    },
    'overlays-dialog': {
      imports: ['UiButton', 'UiDialog'],
      vueSetup: 'const open = ref(false);',
      reactSetup: 'const [open, setOpen] = useState(false);',
      vue: `<UiButton @click="open = true">${text('View policy', '查看政策')}</UiButton>
<UiDialog v-model:open="open" title="${text('Version history', '版本历史')}">
  ${text('We keep previous versions for 30 days.', '历史版本保留 30 天。')}
  <template #footer>
    <UiButton @click="open = false">${text('Got it', '知道了')}</UiButton>
  </template>
</UiDialog>`,
      react: `<>
  <UiButton onClick={() => setOpen(true)}>${text('View policy', '查看政策')}</UiButton>
  <UiDialog
    open={open}
    onOpenChange={setOpen}
    title="${text('Version history', '版本历史')}"
    footer={<UiButton onClick={() => setOpen(false)}>${text('Got it', '知道了')}</UiButton>}
  >
    ${text('We keep previous versions for 30 days.', '历史版本保留 30 天。')}
  </UiDialog>
</>`,
    },
    'overlays-drawer': {
      imports: ['UiButton', 'UiDrawer'],
      vueSetup: 'const open = ref(false);',
      reactSetup: 'const [open, setOpen] = useState(false);',
      vue: `<UiButton @click="open = true">${text('File details', '文件详情')}</UiButton>
<UiDrawer v-model:open="open" side="right" aria-label="${text('File details', '文件详情')}">
  <h2>${text('Project brief', '项目简介')}</h2>
  <p>PDF, 2.4 MB</p>
  <UiButton @click="open = false">${text('Close', '关闭')}</UiButton>
</UiDrawer>`,
      react: `<>
  <UiButton onClick={() => setOpen(true)}>${text('File details', '文件详情')}</UiButton>
  <UiDrawer open={open} onOpenChange={setOpen} side="right" aria-label="${text('File details', '文件详情')}">
    <h2>${text('Project brief', '项目简介')}</h2>
    <p>PDF, 2.4 MB</p>
    <UiButton onClick={() => setOpen(false)}>${text('Close', '关闭')}</UiButton>
  </UiDrawer>
</>`,
    },
    'status-feedback-tooltip': {
      imports: ['UiButton', 'UiTooltipSurface', 'useAnchoredTooltip'],
      vueSetup: tooltipSetup,
      reactSetup: tooltipSetup,
      vue: `<UiButton v-bind="triggerProps" aria-disabled="true">${text('Export', '导出')}</UiButton>
<UiTooltipSurface v-bind="tooltipProps">${text('Select a file first.', '请先选择文件。')}</UiTooltipSurface>`,
      react: `<>
  <UiButton {...triggerProps} aria-disabled="true">${text('Export', '导出')}</UiButton>
  <UiTooltipSurface {...tooltipProps}>${text('Select a file first.', '请先选择文件。')}</UiTooltipSurface>
</>`,
    },
    'status-feedback-badge': {
      imports: ['UiBadge'],
      vue: `<UiBadge variant="success">${text('Published', '已发布')}</UiBadge>`,
      react: `<UiBadge variant="success">${text('Published', '已发布')}</UiBadge>`,
    },
    'status-feedback-tag': {
      imports: ['UiTag'],
      vueSetup: 'const selected = ref(false);',
      reactSetup: 'const [selected, setSelected] = useState(false);',
      vue: `<UiTag v-model:selected="selected" interactive>${text('Design', '设计')}</UiTag>`,
      react: `<UiTag interactive selected={selected} onSelectedChange={setSelected}>
  ${text('Design', '设计')}
</UiTag>`,
    },
    'status-feedback-indicator': {
      imports: ['UiStatusIndicator'],
      vue: `<UiStatusIndicator status="success">${text('Online', '在线')}</UiStatusIndicator>`,
      react: `<UiStatusIndicator status="success">${text('Online', '在线')}</UiStatusIndicator>`,
    },
    'status-feedback-progress': {
      imports: ['UiProgress'],
      vue: `<UiProgress label="${text('Uploading', '正在上传')}" :value="65" show-value />`,
      react: `<UiProgress label="${text('Uploading', '正在上传')}" value={65} showValue />`,
    },
    'status-feedback-spinner': {
      imports: ['UiSpinner'],
      vue: `<UiSpinner variant="dots" label="${text('Loading files', '正在加载文件')}" />`,
      react: `<UiSpinner variant="dots" label="${text('Loading files', '正在加载文件')}" />`,
    },
    'status-feedback-skeleton': {
      imports: ['UiSkeleton'],
      vue: '<UiSkeleton :lines="3" width="16rem" />',
      react: '<UiSkeleton lines={3} width="16rem" />',
    },
    'status-feedback-notice': {
      imports: ['UiNotice'],
      vue: `<UiNotice variant="warning">${text('Your trial ends in three days.', '你的试用期将在三天后结束。')}</UiNotice>`,
      react: `<UiNotice variant="warning">${text('Your trial ends in three days.', '你的试用期将在三天后结束。')}</UiNotice>`,
    },
    'status-feedback-toast': {
      imports: ['UiButton', 'UiToast'],
      vueSetup: `const open = ref(false);
const sequence = ref(0);

function notify() {
  sequence.value++;
  open.value = true;
}`,
      reactSetup: `const [open, setOpen] = useState(false);
const [sequence, setSequence] = useState(0);

function notify() {
  setSequence((value) => value + 1);
  setOpen(true);
}`,
      vue: `<UiButton @click="notify">${text('Test notifications', '测试通知')}</UiButton>
<UiToast
  v-model:open="open"
  :reset-key="sequence"
  variant="success"
  message="${text('Notifications are working.', '通知功能正常。')}"
/>`,
      react: `<>
  <UiButton onClick={notify}>${text('Test notifications', '测试通知')}</UiButton>
  <UiToast
    open={open}
    onOpenChange={setOpen}
    resetKey={sequence}
    variant="success"
    message="${text('Notifications are working.', '通知功能正常。')}"
  />
</>`,
    },
  } as const satisfies Record<string, Usage>;
}
