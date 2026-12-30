import { type Locale, localized } from '../../content/locale.ts';
import type { Usage } from './usage';

export function formUsage(locale: Locale) {
  const text = (en: string, zh: string) => localized(en, zh)[locale];

  const roles = `const roles = [
  { value: 'viewer', label: '${text('Viewer', '查看者')}' },
  { value: 'editor', label: '${text('Editor', '编辑者')}' },
];`;

  const plans = `const plans = [
  { value: 'monthly', label: '${text('Monthly', '按月')}' },
  { value: 'yearly', label: '${text('Yearly', '按年')}' },
];`;

  const cities = `const cities = [
  { value: 'lis', label: '${text('Lisbon', '里斯本')}' },
  { value: 'osl', label: '${text('Oslo', '奥斯陆')}' },
  { value: 'rom', label: '${text('Rome', '罗马')}' },
];`;

  const topics = `const topics = [
  { value: 'design', label: '${text('Design', '设计')}' },
  { value: 'code', label: '${text('Code', '代码')}' },
  { value: 'research', label: '${text('Research', '研究')}' },
];`;

  const views = `const views = [
  { value: 'list', label: '${text('List', '列表')}' },
  { value: 'grid', label: '${text('Grid', '网格')}' },
];`;

  /** Show controlled form inputs and field composition in both adapters */
  return {
    'forms-input': {
      imports: ['UiInput'],
      vueSetup: "const name = ref('');",
      vue: `<UiInput v-model="name" aria-label="${text('Name', '姓名')}" placeholder="${text('Your name', '你的姓名')}" />`,
      reactSetup: `const [name, setName] = useState('');`,
      react: `<UiInput
  aria-label="${text('Name', '姓名')}"
  placeholder="${text('Your name', '你的姓名')}"
  value={name}
  onChange={event => setName(event.currentTarget.value)}
/>`,
    },
    'forms-search-box': {
      imports: ['UiSearchBox'],
      vueSetup: "const query = ref('');",
      vue: `<UiSearchBox v-model="query" aria-label="${text('Search docs', '搜索文档')}" placeholder="${text('Search docs', '搜索文档')}" />`,
      reactSetup: "const [query, setQuery] = useState('');",
      react: `<UiSearchBox
  aria-label="${text('Search docs', '搜索文档')}"
  placeholder="${text('Search docs', '搜索文档')}"
  value={query}
  onValueChange={setQuery}
/>`,
    },
    'forms-number-input': {
      imports: ['UiNumberInput'],
      vueSetup: 'const seats = ref<number | null>(2);',
      vue: `<UiNumberInput v-model="seats" aria-label="${text('Seats', '席位数')}" :min="1" :max="10" />`,
      reactSetup: `const [seats, setSeats] = useState<number | null>(2);`,
      react: `<UiNumberInput
  ariaLabel="${text('Seats', '席位数')}"
  min={1}
  max={10}
  value={seats}
  onValueChange={setSeats}
/>`,
    },
    'forms-textarea': {
      imports: ['UiTextarea'],
      vueSetup: "const notes = ref('');",
      vue: `<UiTextarea v-model="notes" aria-label="${text('Notes', '备注')}" placeholder="${text('Add notes', '添加备注')}" :rows="4" />`,
      reactSetup: `const [notes, setNotes] = useState('');`,
      react: `<UiTextarea
  aria-label="${text('Notes', '备注')}"
  placeholder="${text('Add notes', '添加备注')}"
  rows={4}
  value={notes}
  onChange={event => setNotes(event.currentTarget.value)}
/>`,
    },
    'forms-select': {
      imports: ['UiSelect', 'type FormControlValue'],
      vueSetup: `${roles}
const role = ref<FormControlValue>('viewer');`,
      vue: `<UiSelect v-model="role" aria-label="${text('Role', '角色')}" :options="roles" />`,
      reactSetup: `${roles}
const [role, setRole] = useState<FormControlValue>('viewer');`,
      react: `<UiSelect aria-label="${text('Role', '角色')}" options={roles} value={role} onValueChange={setRole} />`,
    },
    'forms-slider': {
      imports: ['UiSlider', 'type SliderValue'],
      vueSetup: 'const volume = ref<SliderValue>(50);',
      vue: `<UiSlider v-model="volume" label="${text('Volume', '音量')}" :step="5" show-value />`,
      reactSetup: `const [volume, setVolume] = useState<SliderValue>(50);`,
      react: `<UiSlider
  label="${text('Volume', '音量')}"
  step={5}
  showValue
  value={volume}
  onValueChange={setVolume}
/>`,
    },
    'forms-checkbox': {
      imports: ['UiCheckbox'],
      vueSetup: 'const subscribed = ref(false);',
      vue: `<UiCheckbox v-model="subscribed">${text('Send me updates', '接收更新通知')}</UiCheckbox>`,
      reactSetup: 'const [subscribed, setSubscribed] = useState(false);',
      react: `<UiCheckbox checked={subscribed} onCheckedChange={setSubscribed}>
  ${text('Send me updates', '接收更新通知')}
</UiCheckbox>`,
    },
    'forms-radio-group': {
      imports: ['UiRadioGroup', 'type FormControlValue'],
      vueSetup: `${plans}
const plan = ref<FormControlValue>('monthly');`,
      vue: `<UiRadioGroup v-model="plan" name="plan" aria-label="${text('Billing cycle', '计费周期')}" :options="plans" />`,
      reactSetup: `${plans}
const [plan, setPlan] = useState<FormControlValue>('monthly');`,
      react: `<UiRadioGroup
  name="plan"
  aria-label="${text('Billing cycle', '计费周期')}"
  options={plans}
  value={plan}
  onValueChange={setPlan}
/>`,
    },
    'forms-switch': {
      imports: ['UiSwitch'],
      vueSetup: 'const alerts = ref(true);',
      vue: `<UiSwitch v-model="alerts">${text('Email alerts', '邮件提醒')}</UiSwitch>`,
      reactSetup: 'const [alerts, setAlerts] = useState(true);',
      react: `<UiSwitch checked={alerts} onCheckedChange={setAlerts}>${text('Email alerts', '邮件提醒')}</UiSwitch>`,
    },
    'forms-input-group': {
      imports: ['UiInputGroup', 'UiInput'],
      vueSetup: "const domain = ref('');",
      vue: `<UiInputGroup aria-label="${text('Website', '网站')}">
  <template #prefix>https://</template>
  <UiInput v-model="domain" aria-label="${text('Domain', '域名')}" placeholder="example.com" />
</UiInputGroup>`,
      reactSetup: `const [domain, setDomain] = useState('');`,
      react: `<UiInputGroup ariaLabel="${text('Website', '网站')}" prefix="https://">
  <UiInput
    aria-label="${text('Domain', '域名')}"
    placeholder="example.com"
    value={domain}
    onChange={event => setDomain(event.currentTarget.value)}
  />
</UiInputGroup>`,
    },
    'forms-otp-input': {
      imports: ['UiOTPInput'],
      vueSetup: "const code = ref('');",
      vue: `<UiOTPInput
  v-model="code"
  aria-label="${text('Verification code', '验证码')}"
  :length="6"
  style="gap: var(--neoverse-space-1)"
/>`,
      reactSetup: `const [code, setCode] = useState('');`,
      react: `<UiOTPInput
  ariaLabel="${text('Verification code', '验证码')}"
  length={6}
  style={{ gap: 'var(--neoverse-space-1)' }}
  value={code}
  onValueChange={setCode}
/>`,
    },
    'forms-combobox': {
      imports: ['UiCombobox', 'type FormControlValue'],
      vueSetup: `${cities}
const city = ref<FormControlValue | null>(null);`,
      vue: `<UiCombobox
  v-model="city"
  aria-label="${text('City', '城市')}"
  placeholder="${text('Find a city', '查找城市')}"
  :options="cities"
/>`,
      reactSetup: `${cities}
const [city, setCity] = useState<FormControlValue | null>(null);`,
      react: `<UiCombobox
  ariaLabel="${text('City', '城市')}"
  placeholder="${text('Find a city', '查找城市')}"
  options={cities}
  value={city}
  onValueChange={setCity}
/>`,
    },
    'forms-multiselect': {
      imports: ['UiMultiSelect', 'type FormControlValue'],
      vueSetup: `${topics}
const selected = ref<FormControlValue[]>(['design']);`,
      vue: `<UiMultiSelect v-model="selected" aria-label="${text('Topics', '主题')}" :options="topics" />`,
      reactSetup: `${topics}
const [selected, setSelected] = useState<FormControlValue[]>(['design']);`,
      react: `<UiMultiSelect
  ariaLabel="${text('Topics', '主题')}"
  options={topics}
  value={selected}
  onValueChange={setSelected}
/>`,
    },
    'forms-date-picker': {
      imports: ['UiDatePicker'],
      vueSetup: 'const date = ref<string | null>(null);',
      vue: `<UiDatePicker v-model="date" aria-label="${text('Due date', '截止日期')}" placeholder="${text('Choose a due date', '选择截止日期')}" />`,
      reactSetup: 'const [date, setDate] = useState<string | null>(null);',
      react: `<UiDatePicker
  ariaLabel="${text('Due date', '截止日期')}"
  placeholder="${text('Choose a due date', '选择截止日期')}"
  value={date}
  onValueChange={setDate}
/>`,
    },
    'forms-time-picker': {
      imports: ['UiTimePicker'],
      vueSetup: "const time = ref('09:30');",
      vue: `<UiTimePicker v-model="time" aria-label="${text('Start time', '开始时间')}" />`,
      reactSetup: "const [time, setTime] = useState('09:30');",
      react: `<UiTimePicker ariaLabel="${text('Start time', '开始时间')}" value={time} onValueChange={setTime} />`,
    },
    'forms-file-upload': {
      imports: ['UiFileUpload', 'type FileUploadItem'],
      vueSetup: 'const files = ref<FileUploadItem[]>([]);',
      vue: `<UiFileUpload
  v-model="files"
  label="${text('Choose images', '选择图片')}"
  description="${text('Up to three PNG or JPEG files.', '最多选择三张 PNG 或 JPEG 图片。')}"
  accept="image/png,image/jpeg"
  multiple
  :max-files="3"
/>`,
      reactSetup: 'const [files, setFiles] = useState<FileUploadItem[]>([]);',
      react: `<UiFileUpload
  label="${text('Choose images', '选择图片')}"
  description="${text('Up to three PNG or JPEG files.', '最多选择三张 PNG 或 JPEG 图片。')}"
  accept="image/png,image/jpeg"
  multiple
  maxFiles={3}
  value={files}
  onValueChange={setFiles}
/>`,
    },
    'controls-segmented-control': {
      imports: ['UiSegmentedControl'],
      vueSetup: `${views}
const view = ref('list');`,
      vue: `<UiSegmentedControl v-model="view" aria-label="${text('View', '视图')}" :options="views" />`,
      reactSetup: `${views}
const [view, setView] = useState('list');`,
      react: `<UiSegmentedControl
  ariaLabel="${text('View', '视图')}"
  options={views}
  value={view}
  onValueChange={setView}
/>`,
    },
    'forms-field-states': {
      imports: ['UiField', 'UiInput'],
      vueSetup: "const username = ref('');",
      vue: `<UiField
  v-slot="{ controlAttrs }"
  control-id="username"
  label="${text('Username', '用户名')}"
  required
  :validation="username.length < 3 ? 'error' : 'success'"
  :message="username.length < 3 ? '${text('Use at least 3 characters.', '请至少输入三个字符。')}' : '${text('Looks good.', '用户名可用。')}'"
>
  <UiInput
    v-bind="controlAttrs"
    v-model="username"
    :validation="username.length < 3 ? 'error' : 'success'"
  />
</UiField>`,
      reactSetup: `const [username, setUsername] = useState('');
const validation = username.length < 3 ? 'error' : 'success';`,
      react: `<UiField
  controlId="username"
  label="${text('Username', '用户名')}"
  required
  validation={validation}
  message={validation === 'error' ? '${text('Use at least 3 characters.', '请至少输入三个字符。')}' : '${text('Looks good.', '用户名可用。')}'}
>
  {controlAttrs => (
    <UiInput
      {...controlAttrs}
      value={username}
      validation={validation}
      onChange={event => setUsername(event.currentTarget.value)}
    />
  )}
</UiField>`,
    },
  } as const satisfies Record<string, Usage>;
}
