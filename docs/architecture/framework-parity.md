# Vue / React 功能对应

Status: adopted

Vue 与 React 提供相同的公开组件。两套适配复用 Tokens、Tailwind 组件样式、Motion 与 Overlay Runtime，业务数据和路由仍由使用方管理。

## 状态与事件

| 用途 | Vue | React |
| --- | --- | --- |
| 文本、选择值 | `v-model` / `update:modelValue` | `value` / `onChange`，Select、RadioGroup 使用 `onValueChange` |
| [TimePicker 时间字符串](form-control-contract.md#time-entry) | `v-model` / `update:modelValue` | `value` / `onValueChange` |
| SearchBox 查询值 | `v-model` / `update:modelValue` | `value` / `onValueChange` |
| SegmentedControl | `v-model` / `defaultValue` / `stretch` | `value` / `defaultValue` / `onValueChange` / `stretch` |
| [分段控件选择来源](README.md#selection-and-navigation-responsibilities) | `@option-select="(value, button) => …"` | `onOptionSelect={(value, button) => …}` |
| Checkbox、Switch | `v-model` | `checked` / `defaultChecked` / `onCheckedChange` |
| TerminalPrompt | `v-model` / `busy` | `value` / `defaultValue` / `onValueChange` / `busy`，同时保留原生 `onChange` |
| [Tabs 外置面板](README.md#tabs-appearance) | `v-model` / `panelId`，`TabOption.id` | `value` / `onValueChange` / `panelId`，`UiTabOption.id` |
| [Tabs 无选中项与重选](README.md#tabs-appearance) | `:model-value="null"` / `@reselect` | `value={null}` / `onReselect` |
| [Toast 单操作与重新计时](overlay-contract.md#toast) | `@action` / `resetKey` | `onAction` / `resetKey` |
| 只读 | `readonly` | `readOnly` |
| 弹层展开 | `open` / `update:open` | `open` / `onOpenChange` |
| 命名内容 | 命名插槽 | 对应的 ReactNode 属性或 render 函数 |
| Field 绑定 | `#default="{ controlAttrs }"` | `children(controlAttrs)` |
| 路由导航 | `as` 传入路由组件 | Action、NavigationItem 使用 `asChild` 包裹路由元素 |
| [Prompt 聚焦与选区](terminal-composition.md) | 组件 ref 的 `focus()` 与 `inputElement` | 原生 input ref |
| [单个对话框的动效](overlay-contract.md#shared-element-motion) | `portalClass` | `portalClassName` |
| [数字输入草稿](form-control-contract.md#number-entry) | `v-model:draft` / `validateDraft` | `draft` / `onDraftChange` / `validateDraft` |

React 的原生事件名称、`className`、`htmlFor` 和 ref 遵循 React 约定。框架适配不要求把这些名称改写为一致的拼写。

`ButtonVariant` 在两端共享：`primary` 为主要蓝色，`secondary` 为次要样式，`ghost` 无填充；`success` 为成功绿，`warning` 为警告琥珀色，`danger` 为危险红，`accent` 为强调紫。

两端从 `@neoverse-ui/tokens` 重导出 `Material`、`SurfaceRole`、`GlassTier`、`SurfacePreset`、`ControlSurfacePreset`、`getSurfaceClass` 和 `isGlassSurface`；门禁校验重导出指向同一份类型声明。两端共用自动材质、显式预设和 Portal 作用域规则。Tabs 的 `variant` 只决定外观，材质跟随最近的局部作用域，见 [Tabs 外观](README.md#tabs-appearance)。材质职责见[组件矩阵](../../contracts/component-matrix.json)，行为细节见[共享材质规范](material-standards.md#shared-material-selection)。

## 地区格式与匹配

- `UiDatePicker` 两端均按地区确定周起点，可通过 `firstDayOfWeek` 显式覆盖，见[表单控件行为规范](form-control-contract.md#framework-bindings)。
- `UiPagination` 两端均支持 `formatPageLabel(page)`，用于生成数字页按钮的完整无障碍名称。未提供时，使用 `pageLabel` 加页码，`pageLabel` 默认为 `Page`。省略 `totalPages` 时，仅显示当页提示和前后翻页按钮，页码与 `hasPrevious`、`hasNext` 由使用方传入。
- `UiDataTable` 的 `formatPageLabel(page, totalPages)` 定制当前页状态；`formatSelectRowLabel(row, rowNumber)` 定制行选择框的无障碍名称，其中 `rowNumber` 从当前页的 `1` 开始计数。省略回调时保留 `pageLabel` 和 `selectRowLabel` 前缀格式。
- `UiCombobox` 和 `UiCommand` 两端分别使用 `filterOption` 和 `filterItem`，见[表单控件行为规范](form-control-contract.md#framework-bindings)与[命令面板契约](overlay-contract.md#command-palette)。

## 命名内容和根元素

- `useDockSelection(active)` 在两端提供 `selected`、`pending` 和 `navigate(destination, action)`。Vue 读入响应式来源并返回计算属性，React 读入当前值。路由仍由应用提供，旧请求完成不会清除新选择。`UiDock` 的 `widthMotionKey` 随标签变化时触发行内宽度过渡。
- `useAnchoredTooltip()` 在两端返回 `triggerProps`、`tooltipProps`、`activeTrigger` 和 `dismiss`。触发器和 `UiTooltipSurface` 分别接收对应属性，详见[提示表面](overlay-contract.md#tooltip-surface)。
- `UiPresence` 退出期间禁止交互，可通过 `failsafeMs` 限制退出等待时间。`contentReveal` 只让 `data-neoverse-content-reveal` 标记的前景淡入淡出，保留表面材质。
- `UiDock` 的共享指示短线、`UiNavigationItem` 的标签和 `UiSegmentedControl` 的选项在 SSR 和水合后都带有 `data-neoverse-content-reveal`。在外层启用 `UiPresence` 的 `contentReveal` 时只淡入淡出最外层标记，不改变选中底板、控件组或外壳。自定义启动时序可用 `.boot [data-neoverse-content-reveal]:not([data-neoverse-content-reveal] *)`，并仅在 `prefers-reduced-motion: no-preference` 时启用动画。图标与页脚由应用自行编排。
- `UiScrollbar` 省略 `target` 或传入 `undefined` 时跟踪文档导航与内容高度。两端优先使用浏览器的 `ScrollTimeline` 定位文档滑块，不支持该能力的 Firefox 保留原生文档滚动条。传入 `HTMLElement` 时，局部滚动条跟踪该元素的尺寸和子元素变化；传入 `null` 时保持停用，不接管文档滚动条。`nativeOnly` 可禁用任一模式的自定义滚动条。两端在模态层锁定文档时均只隐藏文档滚动条并中止拖动，最后一层关闭或卸载后恢复，不改变 `hideNative` 或弹窗内部的滚动。两端均导出 `scrollbarCriticalCss`，供始终隐藏原生滚动条的外壳在服务端内联。

- `UiSearchBox`：Vue 的 `#filters` 对应 React 的 `filters`，两端均使用 `filterLabel`。查询输入、筛选下拉层、清除与表单行为见[表单控件行为规范](form-control-contract.md#search-composition)。
- `UiNavigationItem`：Vue 的 `#suffix`、`#decoration` 对应 React 的 `suffix`、`decoration`。后缀位于标签内部，装饰内容位于内置指示器之前；`trailing` 仍是独立位置。两端的 `wrapLabel` 允许标签换行，紧凑模式仍只向辅助技术提供标签。
- `UiBreadcrumb`：Vue 的 `#separator="{ index }"` 对应 React 的 `renderSeparator({ index })`。索引是分隔符后方条目的从零开始的索引。未提供渲染函数时使用 `separator`；函数返回 `null` 时保留位置，不渲染分隔符内容。
- `UiTableOfContents`：两端共用 `appearance`，提供 `rail`（默认，简约无竖线目录，保留既有取值）、`bulleted`（用实心和空心圆点区分层级）、`numbered`（显示条目序号）。三种样式均保留层级缩进、原生锚点和 `aria-current="location"`。当前项随滚动更新，Vue 使用 `update:activeId`，React 使用 `onActiveChange`。
- `UiPresence` 和 `UiNotice` 的 `as` 接受标签名。`UiDock` 和 `UiControlSurface` 也可使用自定义组件；组件须把收到的属性和内容转交给根元素。
- `UiProfileCard` 的 `#status`、`#actions` 对应 React 的 `status`、`actions`。卡片本身不是链接，操作只由传入的按钮或链接触发。
- `UiDetailList` 的默认插槽和 React 的 `children` 接受原生 `div` 分组，每组包含 `dt` 与 `dd`，可传入状态、链接或按钮。
- `UiDistribution` 共用 `DistributionItem`。互斥分类用 `ring` 显示合计和占比；可重叠分类用 `bars` 比较相对最大值，不显示合计。两种图都保留分类名称和原始数值。

## 本次补齐

- 导航：`UiControlSurface`、`UiNavigationItem`、`UiSegmentedControl`。两种适配器的 `UiDock` 都是横向导航，支持 `shape="rounded"` 和 `shape="pill"`，默认启用 `navigationIndicator`。`layout="inline"` 默认将图标放在文字旁，`layout="stacked"` 让各项等宽，图标在上、文字在下，选中底板省略短线。图标使用 `UiNavigationItem` 的 Vue `icon` 插槽或 React `icon` 属性。纵向导航使用 `UiSidebar`。
- 反馈：`UiBadge`、`UiStatusIndicator`、`UiTooltipSurface`、`UiSkeleton`。
- 数据展示：`UiStatCard`、`UiDistribution`、`UiProfileCard`、`UiDetailList`、`UiTimeline`、`UiStepFlow`。
- 终端：`UiTerminalSurface`、`UiTerminalTranscript`、`UiTerminalLine`、`UiTerminalPrompt`、`UiTerminalEcho`。Echo 使用共享提示符分段渲染器，历史为可选择的纯文本，不产生输入框或 Tab 停靠点。
- 文档与局部容器滚动：`UiScrollbar` 的 `orientation` 支持 `"vertical"`（默认）、`"horizontal"` 和 `"both"`，包含拖拽、轨道定位、自动隐藏和卸载清理。`UiScrollArea`、终端日志、代码块、侧边栏、弹出层和 Playground 滚动区域均使用同款浮层滚动条，无需重复添加。
- Vue 公开导出已有的 `SkeletonVariant` 类型。

TerminalPrompt 的 `suggestion` 在两端都只显示匹配的候选后缀；接收候选和执行命令由使用方处理。终端输出仅在读者处于末尾时跟随更新。Timeline 与 StepFlow 的 React `renderItem` 接收 `{ item, index }`，StepFlow 还提供 `renderStatus`。

## 验证与边界

- `contracts/framework-parity.json`：校验组件、数据结构、字面量类型和登记的命名插槽对应关系，覆盖两条成熟度轨道。
- `packages/react/src/tests/runtime/parity.test.tsx`：SSR、原生语义、可访问标签、默认状态与定制内容。
- `/react-fixture?contract-fixtures`：Design Lab 中的实际 React DOM 与状态示例。
- `tests/e2e/parity/parity.spec.ts`：桌面和移动端、深浅主题下每个 React 适配器的语义 DOM、主题解析与共享控件名称；键盘选择、受控拒绝、终端补全、输出跟随、滚动条拖拽等交互分别由 `components/` 下的对应规格覆盖。
- `scripts/release/verify-packages.ts`：在临时消费项目安装本地打包产物，检查公开导出和类型。

新 React 适配的真实产品使用验证和发布级截图仍待补充。已有矩阵中的 Vue / 共享组件验收记录保留，新增 `reactValidation` 单独记录 React 的验证范围。新增运行态示例不作为真实产品验收或成熟度提升依据。

Neoverse-Doc 现有 React 接入继续使用原有组件；本次不通过替换消费项目的业务界面来制造新增组件的使用证据。Vue 的 XCA / Slides 等已有消费记录也不自动视为 React 验证。
