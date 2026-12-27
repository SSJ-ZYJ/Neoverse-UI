# 表单控件行为规范

Status: adopted

[English](../../architecture/form-control-contract.md)

<!-- Source: docs/architecture/form-control-contract.md -->
<!-- Source-SHA256: 19341feb3fdfa5cc6ab6a60ff03067a577e1fe16afc041bec3c318127cff4306 -->

Neoverse-UI 表单控件在 Vue 与 React 之间共享同一套状态、无障碍与样式规则。原生 HTML 控件仍是交互语义的来源；组件层增加 Neoverse 材质、几何、状态语言与框架绑定。

## 状态模型

所有规范表单控件使用同一套校验词汇：

| 状态 | 规则 |
| --- | --- |
| `validation="none"` | 默认状态，不渲染校验强调。 |
| `validation="error"` | 使用 danger 语义变量，并把 `aria-invalid` 默认设为 true。 |
| `validation="warning"` | 使用 warning 语义变量，但不把值标记为无效。 |
| `validation="success"` | 使用 success 语义变量，不改变原生有效性。 |
| `disabled` | 把控件移出交互，并使用禁用前景/背景角色。 |
| `readonly` / `readOnly` | 保持控件可聚焦、可提交，同时阻止值变化。 |

消费项目显式提供的 `aria-invalid` 始终优先于由校验状态推导的默认值。
错误、警告和成功状态默认绘制 1.5 px 外描边，不改变字段尺寸，也不取代键盘焦点指示。
指针聚焦后可直接编辑，不显示键盘焦点环；使用 Tab 导航时保留清晰的焦点环。

## 共享控件

规范控件集合：

- `UiInput`、`UiTextarea` 与 `UiSelect` 用于文本和选择输入。消费项目提供的 `class` 与 `style` 落在多行文本外壳上，因此宽度约束会让缩放手柄、边缘处理与阴影始终跟随可见输入区域。
- `UiCheckbox`、`UiRadioGroup` 与 `UiSwitch` 用于选择输入。
- `UiNumberInput`、`UiSlider`、`UiInputGroup` 与 `UiOTPInput` 用于步进、范围、组合与分段输入，复用同一套校验词汇、禁用/只读阻止规则与 `aria-invalid` 优先级。`UiInputGroup` 使用与独立输入框相同的材质，控件、前缀和后缀共用一层背景。它不持有值。
- `UiSearchBox` 用于输入查询文本和组合可选筛选控件。
- `UiField` 用于标签、描述、必填标记、控件放置与校验消息组合。

使用深色极光玻璃时，文本框、选择框和每个验证码输入格都保留深色背景的色彩，同时限制高光亮度，保证文字可读。

文本框及 `UiCombobox`、`UiMultiSelect`、`UiNumberInput`、`UiOTPInput`、`UiCommand` 中的输入区域与终端提示符共用同一种闪烁光标。输入时光标常亮，随当前验证码格或查询框移动。密码框保留浏览器原生遮罩和自动填充，光标覆盖层和动效状态只使用遮罩圆点，不保存密码明文。邮箱框保留 `type="email"`、原生校验、自动填充和移动端邮箱键盘。`UiInput type="number"` 保留原生数字输入、数值约束和步进按钮。即使提交值不包含刚输入的负号或末尾小数点，光标也会跟随框内显示的草稿。邮箱框和数字框的共用光标跟随点击、编辑和方向键移动。按词跳转或触屏自动调整落点后若无法可靠定位，则暂用浏览器光标，直到插入位置重新确定。选中文本、使用输入法组字或启用强制颜色模式时，保留浏览器光标。只读与禁用的文本框不绘制插入光标。

输入、删除、点击或用键盘移动时，光标都会向新的插入位置拉伸。同一行内水平移动，在多行文本框中跨行时沿直线移动。前缘先到，尾缘随后收拢。连续编辑或中途换向时，光标从当前绘制的形状继续移动，不等待上一段动效结束。滑行时长受 glide 变量限制。滚动控件或启用减少动态效果偏好时，光标直接落在插入位置。验证码仍逐格切换，不在格子之间拉伸。

选择控件保留原生 `input` 元素。Checkbox 与 Switch 使用原生 checkbox 状态；RadioGroup 使用按 `name` 分组的原生 radio 输入。视觉控件是相邻的展示层，不替代浏览器语义。
选中底色和单选圆点按原尺寸淡入淡出。按住开关时，圆形滑块向中央轻移，不会变宽。启用减少动态效果偏好时，滑块不预移，切换时直接落在选中端。

透明的选择输入显式填满其视觉行；在 WebKit 中，单独使用 `inset: 0` 不会拉伸替换型 checkbox 输入。这样既让可见选择文本位于原生命中区域内，又不改变已绘制控件的尺寸。鼠标聚焦策略仍归浏览器所有；键盘聚焦与空格激活与指针激活分开测试。

Slider 的每个滑块均使用原生范围输入。单值滑块以 `ariaLabel` 或可见的 `label` 为无障碍名称；区间滑块在名称后附加各端点的标签。`inputId` 可将外部标签关联到首个输入，`ariaValueText` 可为单值补充单位。`step="any"` 保留小数，不按步长取整，也不显示刻度。Slider 与 Progress 共用中性胶囊轨道。Slider 的填充与分段控件的选中项保持一致：极光玻璃使用半透明底色和渐变，实体与磨砂材质使用纯色。Progress 保留主题色填充。滑块采用紧凑圆片手柄（无常驻光环）、短线刻度，并保留键盘焦点环。滑块填充条即时跟随原生手柄，不加过渡延迟。三种材质均使用不透明的中性手柄，不叠加材质专属渐变或背景滤镜。

## 框架绑定

| 行为 | Vue | React |
| --- | --- | --- |
| 文本值 | `v-model` | 原生 `value/defaultValue/onChange` |
| SearchBox 查询值 | `v-model`（`modelValue` / `update:modelValue`） | `value` / `onValueChange` |
| SearchBox 筛选控件 | `#filters` | `filters`（`ReactNode`） |
| SearchBox 筛选标签 | `filterLabel` | `filterLabel` |
| Checkbox / Switch 值 | `v-model<boolean>` | `checked/defaultChecked/onChange` 加 `onCheckedChange` |
| RadioGroup 值 | `v-model<string \| number>` | `value/defaultValue` 加 `onValueChange` |
| 只读 | `readonly` | `readOnly` |
| 校验 | `validation` | `validation` |
| Field 关联 | `control-id` | `controlId` |

框架特定的绑定语法有意保留。对应关系意味着语义与视觉状态等价，而不是在所用框架已有原生约定时强行统一 prop 拼写。

Vue 的 Input 与 Textarea 使用感知组合输入的原生 `v-model` 行为：未完成的 IME 文本不会提交到模型，也不会被无关的消费项目重渲染覆盖。设置 `type="number"` 的 `UiInput` 仍回传字符串。React 文本输入保留原生 `value/defaultValue/onChange` 与组合事件；消费项目应使用框架自身的组合输入约定。Vue 模型状态归消费项目所有；省略模型不是独立的非受控/默认值 API。React 原生 Input/Textarea 支持非受控 `defaultValue` 与原生表单重置。

自动填充改变文本但只触发 `change` 时，Vue 的 `UiInput` 也会更新 `v-model`。值仍为字符串，保留一次性验证码的前导零。`input` 之后的同值 `change` 不会重复上报模型更新。原生监听器仍会收到原始事件。只写入 DOM 而不触发这两种事件时，模型不会收到通知。

Select 在两套适配器中都是受控选择组件：Vue 使用 `modelValue`/`update:modelValue`，React 使用 `value`/`onValueChange`。两者都不承诺非受控 `defaultValue` 模式。被拒绝的更新不会改变显示的选择或隐藏的提交值。触发器上的 ArrowDown/ArrowUp 打开列表框并聚焦当前选中的启用项，无法聚焦时回退到第一个/最后一个启用项。方向键、Home 与 End 在启用项之间导航；Escape 关闭并恢复触发器焦点。禁用/只读控件不接受变化。SSR 稳定 ID 通过 `aria-controls` 关联 combobox 与 listbox。

表单弹层遵循[文档浮层](overlay-contract.md)。Combobox 和 MultiSelect 的相邻选项之间留有间距，多选时相邻的已选项也保持分隔。新增或移除 MultiSelect 标签时，新标签淡入，被移除的标签在原位淡出，其余标签与输入框滑动到新位置；启用减少动态效果时，所有变化立即完成。

`UiCombobox` 默认对标签、说明和关键词执行不区分大小写的子串匹配。`filterOption(option, query)` 替换非空查询的匹配规则。回调收到去掉首尾空白、保留大小写的原始查询；空查询显示全部选项。启用 `allowCustom` 时，即使匹配规则排除了已有选项，也不会把同名选项作为自定义值。

筛选已展开的 Combobox 或 MultiSelect 时，列表框高度平滑变化，仍匹配的选项移动到新位置，新增选项在原位淡入。两者和 Select 的选中标记独立过渡，不影响选项文字。启用减少动态效果时，筛选和选中状态立即更新。

日历标题栏可以在同一浮层内直接选择年份和月份。点选年份后进入月份，点选月份后进入日期。切换时旧网格放大淡出，新网格由小到大进入，浮层外框保持原位。翻月或用键盘跨月时，日期网格也会平滑切换。关闭时文字先淡出，浮层再回缩。启用减少动态效果时立即切换和关闭。可选范围为 1970 年 1 月 1 日至次年 12 月 31 日，`min` 和 `max` 可以缩小范围。浏览或关闭日历不会改变表单值，点选日期后立即提交 `YYYY-MM-DD` 并关闭浮层。

为每个 `UiField` 设置唯一的 `controlId`，将 `controlAttrs` 直接传给 `UiDatePicker`（Vue 用 `v-bind="controlAttrs"`，React 用 `{...controlAttrs}`）。触发按钮接收 `id` 和 `aria-describedby`，点击标签即可激活对应按钮，描述和校验消息也与该按钮关联。`aria-controls` 指向独立的日历 ID。禁用或只读时均不打开日历，只读按钮仍可聚焦。

`UiDatePicker` 按 `locale` 决定日历的第一列；省略时采用当前环境的地区设置。`firstDayOfWeek` 接受 `0`（周日）到 `6`（周六），用于显式覆盖默认值。Home 和 End 按日历显示的周边界移动。

## 数值输入

`UiNumberInput` 默认在输入时回传解析出的数值。失焦或按 Enter 时，未完成的输入会恢复为模型值，可解析的数值会被限制在指定范围内并按精度格式化。要保留输入原文，Vue 使用 `v-model:draft`，React 使用 `draft` 和 `onDraftChange` 绑定字符串。空字符串也会启用此模式。

每次编辑先回传原文，再通过 Vue 的 `v-model` 或 React 的 `onValueChange` 回传数值。输入为空、未完成、不是有限数或越界时，结果为 `null`。对于 `min` 和 `max` 之间（含边界）的数值，还可以用 `validateDraft(raw, value)` 检查写法或数值。例如，`raw => /^\d+$/.test(raw)` 会拒绝可解析为 100 的 `1e2`。结果为 `null` 时，表单应阻止提交；带 `name` 的原生输入框仍按原文提交。

失焦或按 Enter 不改变受控草稿。方向键和步进按钮仍按 `step`、上下限和 `precision` 调整数值，再回传格式化的草稿与校验结果。重置时同时设置草稿和数值，即使上一次有效的数值没有变化，也能恢复指定原文。

## 时间输入

`UiTimePicker` 编辑本地 24 小时制时间。Vue 使用 `v-model`，React 使用 `value` 和 `onValueChange` 绑定字符串。`name` 用于表单提交，`inputId` 用于关联标签。输入时逐步回传编辑内容，`0935` 会自动变成 `09:35`，冒号前只有一位小时数时自动补零。非空时间格式有误时，输入框失焦后显示错误。必填规则、日期和时区由应用管理。

点击时钟打开小时和分钟两列滚轮，初始选中当前时间。值为空或无效时从 `00:00` 开始。滚动、点选、上下方向键、Home 和 End 只调整草稿。鼠标滚轮每滚一格，只调整指针所在列的一行，键盘焦点保持原位。两列可以独立双向循环，小时在 23 和 00 之间衔接，分钟在 59 和 00 之间衔接。分钟跨界时不改变小时。Home 和 End 仍定位到首项和末项。

点选或滚动时，目标行平滑移到中央。开启减少动态效果后直接定位。连续滚动会更新当前动画的目标，无需重新起步。移动途中按 Enter 或点击完成也会提交目标时间 `HH:mm`。取消、按 Escape 或点击浮层外部会放弃草稿。禁用和只读时无法打开浮层。通过 `ariaLabel`、`adjustLabel`、`hourLabel`、`minuteLabel`、`cancelLabel`、`confirmLabel` 设置输入框、触发器、滚轮和操作按钮的本地化文案。

## 搜索组合

`UiSearchBox` 复用组合字段表面，包含固定为 `type="search"` 的原生 `input` 和行内清除按钮。`id`、`name`、`placeholder`、`aria-label` 和数据属性等原生属性传给输入框。类名（Vue 中的 `class`、React 中的 `className`）、`style` 和局部 `data-neoverse-material` 作用域应用于外层元素。通过关联标签或 `aria-label` 为输入框提供无障碍名称。

查询值为由消费项目控制的字符串，省略时默认为空字符串。`disabled`、`readonly` / `readOnly` 和 `validation` 作用于搜索输入框；显式设置的 `aria-invalid` 优先。清除按钮仅在查询非空且可编辑时显示，激活后焦点返回输入框。无障碍名称由 `clearLabel` 设置，默认为 `Clear search`。在查询输入框中按 Enter 保留原生表单提交行为。

可选筛选控件可由任意控件组成，放在默认关闭的下拉浮层中。点击或轻触查询输入框，或在其中按 ArrowDown，会打开浮层且不移走焦点；仅聚焦输入框不会打开浮层。点击、轻触末尾的筛选按钮，或在按钮上按 Enter 或空格键，可切换浮层的开关状态，查询输入框禁用或只读时也可使用。`filterLabel` 同时设置按钮和浮层中 `group` 的无障碍名称，默认为 `Filters`。按钮使用 `aria-expanded` 表示展开状态，并通过 `aria-controls` 关联筛选组。

Tab 按 DOM 顺序在控件间移动，不限制焦点范围。在外部按压，或焦点移到搜索字段及其筛选浮层之外时，下拉浮层关闭，不把焦点拉回。Escape 首先关闭已打开的嵌套 Select 列表框，再关闭筛选浮层，并把焦点归还给打开它的输入框或筛选按钮。两者均已关闭时，在输入框中按 Escape 清除非空且可编辑的查询。Escape 不干预 IME 组合输入。

筛选组遵循[文档浮层定位](overlay-contract.md#顶层行为)和[锚定动画](overlay-contract.md#共享元素动画)规范。消费项目管理筛选控件的值和禁用或只读状态。打开或关闭浮层以及清除查询都不会重置筛选条件。SearchBox 不创建表单，不持有搜索数据，也不执行匹配或请求结果。

## 文件上传

`UiFileUpload` 在本地校验文件。默认按 `maxFiles` 的剩余名额接收合格文件，并报告拒收的文件。启用 `rejectBatchOnOverflow` 后，组件先检查原始批次的文件数量，再校验类型和大小。数量超限时，整批文件的拒收原因均为 `count`，不触发选择事件，也不更新值。多选时已有文件占用名额；单选时最多接收 1 个新文件，成功后才替换原文件。原生文件选择器仍为单选，取消选择不会清空原值。

`formatRejection(rejection, limits)` 可替换默认的英文提示。第一个参数包含文件、拒收原因（`type`、`size` 或 `count`）和默认提示，第二个参数包含选择时的 `accept`、以字节为单位的 `maxSize`、`maxFiles` 和 `existingCount`。切换语言时可更新当前提示，无需重新校验。相同提示只显示一次。消费项目在其他位置提供无障碍反馈时，可返回空字符串省略对应提示。Vue 的 `reject` 和 React 的 `onReject` 仍会收到全部原始拒收记录。解码、裁剪和上传由消费项目负责。

## Field 组合

`UiField` 不执行校验，也不持有应用状态。它只组合：

1. 通过 `controlId` 关联的可选标签，
2. 可选描述，
3. 控件插槽/子节点，
4. 可选校验或帮助消息，
5. 必填与禁用展示状态。

校验规则、消息内容、表单提交与服务端错误仍由消费项目负责。

Field 平滑切换帮助和校验消息，`aria-describedby` 立即更新。FileUpload 为文件行和拒收提示提供过渡，选择与移除事件不等待动画结束。启用减少动态效果时跳过这些过渡。

### 可访问控件绑定

Field 为描述与消息节点渲染 ID，这些 ID 从 `controlId` 派生；未提供控件 ID 时使用 SSR 稳定的框架 ID。`descriptionId` 与 `messageId` 可以覆盖默认值。

Vue 默认作用域插槽暴露 `{ controlAttrs }`；React 接受函数子节点 `(controlAttrs) => ReactNode`。公开的 `FieldControlAttrs` / `UiFieldControlAttrs` 包含：

- 提供 `controlId` 时的 `id`，
- 当前已渲染描述与消息对应的 `aria-describedby`，
- Field 标记为真时的原生 `required` 与 `disabled`。

消费项目把这些属性绑定/展开到真实控件上。Field 不克隆任意子节点，也不静默传播状态；普通子节点仍受支持。从 Field 移除的描述/消息也会移除其关联。消费项目提供的额外描述 ID 必须显式合并。校验状态仍独立传给控件。

### 表单重置

提交由原生名称与值决定。表单重置期间，Vue `v-model` 与 React 受控状态仍归消费项目所有；消费项目必须显式重置该状态。React 非受控原生选择输入使用浏览器 `defaultChecked` 与表单重置行为。Field 没有独立值模型或重置引擎。

React Switch 通过 `role="switch"` 暴露原生 checkbox 的 `checked` 状态，但不在 `aria-checked` 中重复它。这样在原生表单重置与消费项目重渲染后，无障碍状态仍然正确，遵循 [WAI-ARIA Switch 模式](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)。

## 样式归属

表单几何、状态颜色、选择控件尺寸、Switch 几何与 Field 间距归 `components.formControl` 下的变量所有。Tailwind 组件 CSS 消费这些变量。框架适配器不得引入硬编码几何或独立颜色配方。

公开接口流程：

```text
Token -> form-control.css -> Vue/React adapter -> unit contract -> Playground -> consumer validation
```

新增表单控件必须在导出它的同一次改动中登记到组件成熟度矩阵。