# Neoverse-UI 核心组件扩展实施计划

Status: historical

已完成并随 0.5.0 发布（2026-12-05）。20 个新增组件全部进入组件矩阵与两套适配器；当前状态以[组件契约矩阵](../../../docs/architecture/component-contract-matrix.md)为准。

更新：2026-11-29。本计划基于 `dev` 分支当前工作区（`d49beed` 加未提交的 Glass / Table 修改）
与现有 45 个公开组件，覆盖 20 个新增组件的增量实施。工作区已有修改全部保留，不执行提交、
推送、版本发布或破坏性 Git 操作。

## 现状检查结论

| 检查项 | 结论 |
| --- | --- |
| 分支与工作区 | `dev`；15 个已修改文件、3 个新增 changeset，均与 Glass 边缘、Table 单边描边和嵌套滚动有关，本任务不触碰 |
| 现有组件 | 45 个公开组件，Vue 0.4.0 / React 0.4.0；20 个目标组件均未导出 |
| 可复用样式 | `.neoverse-prose`、`.neoverse-code-block`、`.ui-divider` 已有完整 CSS，但没有 Vue / React 适配器 |
| 可复用运行时 | Overlay Runtime（定位、light dismiss、焦点）、Motion presence、UiSurface / UiControlSurface、UiField、UiTable、UiScrollbar、UiNavigationItem、UiDisclosure、UiDrawer |
| 组件请求 | `contracts/component-requests/` 无未关闭请求，本次按直接实施处理，不新建 CR |
| 门禁 | 组件目录只允许 `actions/display/forms/motion/navigation/overlays/surfaces/terminal`；源文件 300/500 行、CSS 400/600 行、目录 15/25 个文件；矩阵、parity、文档行、单元测试引用和 Playground 分类必须同步 |
| 依赖策略 | Batch A 不引入外部依赖；复杂组件在对应批次单独评估，默认自研轻量实现，避免把外部视觉体系带入 |

## 组件归属

| 批次 | 组件 | 适配器目录 | 主要复用 |
| --- | --- | --- | --- |
| A | `UiSlider` | `forms` | form-control 契约、Motion feedback |
| A | `UiNumberInput` | `forms` | form-control 契约、UiInput 外观 |
| A | `UiProgress` | `display` | 轨道 / 填充令牌、Motion |
| A | `UiSpinner` | `display` | 既有 loading 关键帧、reduced motion |
| A | `UiDivider` | `display` | 既有 `.ui-divider` 变体 |
| A | `UiInputGroup` | `forms` | form-control 几何、UiInput / UiButton |
| A | `UiOTPInput` | `forms` | form-control 契约、焦点管理 |
| A | `UiTag` | `display` | Badge 色彩角色、交互状态 |
| B | `UiProse` | `display` | `.neoverse-prose` |
| B | `UiCodeBlock` | `display` | `.neoverse-code-block`、复制 / 行号行为 |
| B | `UiTableOfContents` | `navigation` | Scroll Spy、锚点 |
| B | `UiImagePreview` | `overlays` | Overlay Runtime、焦点陷阱 |
| B | `UiHoverCard` | `overlays` | Overlay Runtime、延迟策略 |
| C | `UiCombobox` | `forms` | Overlay Runtime、选项集合、键盘导航 |
| C | `UiMultiSelect` | `forms` | 与 Combobox 共享选项逻辑 |
| C | `UiCommand` | `overlays` | Overlay Runtime、搜索匹配、分组 |
| D | `UiSidebar` | `navigation` | NavigationItem、Disclosure、Drawer |
| D | `UiScrollArea` | `surfaces` | `scrollbar-immersive`、Scrollbar 令牌 |
| D | `UiDataTable` | `display` | UiTable、排序 / 分页纯函数 |
| D | `UiDatePicker` | `forms` | Overlay Runtime、日期纯函数、本地化 |

## 实施与验收顺序

每个批次独立完成以下闭环，再进入下一批次：

1. Tokens：新增组件 CSS 变量默认值与 TypeScript 名称映射，接入 `componentCssVariables`。
2. Tailwind：新增组件选择器，接入 `components.css`；需要随 `prose.css` 发布的样式单独登记。
3. Vue / React：同名 Props、状态语义、事件与 aria 契约；表单控件接入 form-control 契约，浮层接入 Overlay Runtime。
4. 单元测试：关键交互、边界输入、禁用 / 只读、清理与 SSR 稳定性。
5. Playground：页面注册、可编辑 Specimen、Reset、材质作用域、深浅主题。
6. 契约：`component-matrix.json`、`framework-parity.json`、契约矩阵文档行、公开导出。
7. 验证：`bun run typecheck`、相关包单元测试、`bun run check:contracts`、`bun run build`；浏览器用例按改动范围增量执行。

## Batch A 验收标准

- 单值与范围 Slider 均可用键盘操作，范围值不交叉；进度与 Spinner 在 reduced motion 下保持可读的静态状态。
- NumberInput 在非法输入、上下限、精度与空值之间有一致行为，不把 `NaN` 写入模型。
- OTP 支持粘贴分发、退格回退、方向键移动与 `autocomplete="one-time-code"`，输入长度和顺序稳定。
- InputGroup 不复制表单状态，只负责组合与焦点外观；Tag 的选中与移除语义和 Badge 明确区分。
- Divider 垂直模式不携带水平外边距，标签对齐三档可用。
- 八个组件在 Vue / React 的公开 Props 一致，矩阵、parity、文档与 Playground 同步。

## 实施状态

更新：2026-11-29 22:10。

Batch A–D 已完成，20 个新组件全部落地并通过全部门禁：

| 组件 | Vue | React | Tokens / CSS | 单元测试 | Playground |
| --- | --- | --- | --- | --- | --- |
| `UiSlider` | 完成 | 完成 | 完成 | 范围顺序、步长、刻度、读值 | `forms-slider` |
| `UiNumberInput` | 完成 | 完成 | 复用 form-control | 上下限、精度、非法草稿、方向键 | `forms-number-input` |
| `UiInputGroup` | 完成 | 完成 | 完成 | 前缀 / 后缀 / 不持有值 | `forms-input-group` |
| `UiOTPInput` | 完成 | 完成 | 完成 | 粘贴分发、退格、焦点、净化 | `forms-otp-input` |
| `UiProgress` | 完成 | 完成 | 完成 | 钳制、环形偏移、不确定态 | `status-feedback-progress` |
| `UiSpinner` | 完成 | 完成 | 完成 | 状态播报、尺寸、隐藏标签 | `status-feedback-spinner` |
| `UiDivider` | 完成 | 完成 | 复用 prose 令牌 | 语义、装饰、垂直、标签 | `data-display-divider` |
| `UiTag` | 完成 | 完成 | 复用 Badge 色彩 | 选中、移除、禁用 | `status-feedback-tag` |
| `UiProse` | 完成 | 完成 | 复用 prose 令牌 | 语义、行宽、内容 | `data-display-prose` |
| `UiCodeBlock` | 完成 | 完成 | 完成 | 行号、高亮、复制、折叠 | `data-display-code-block` |
| `UiTableOfContents` | 完成 | 完成 | 完成 | 层级、当前项、点击 | `navigation-toc` |
| `UiHoverCard` | 完成 | 完成 | 完成 | 延迟、焦点、Esc、浮层 | `overlays-hover-card` |
| `UiImagePreview` | 完成 | 完成 | 完成 | 缩放、平移、键盘、说明 | `overlays-image-preview` |
| `UiCombobox` | 完成 | 完成 | 完成 | 过滤、自定义值、键盘、ARIA | `forms-combobox` |
| `UiMultiSelect` | 完成 | 完成 | 完成 | 标签增删、上限、清空、键盘 | `forms-multiselect` |
| `UiCommand` | 完成 | 完成 | 完成 | 分组、过滤、快捷键、模态 | `overlays-command` |
| `UiSidebar` | 完成 | 完成 | 完成 | 折叠、头尾、导航指示 | `navigation-sidebar` |
| `UiScrollArea` | 完成 | 完成 | 完成 | 粘性头、边缘阴影、方向 | `surfaces-scroll-area` |
| `UiDataTable` | 完成 | 完成 | 完成 | 排序、分页、多选、吸顶 | `data-display-data-table` |
| `UiDatePicker` | 完成 | 完成 | 完成 | 日历、范围、键盘、清除 | `forms-date-picker` |

验证结果：

- `bun run check`：16/16 通过（Biome、文本、语言、文档、Stylelint、Tailwind、材质、矩阵、布局、parity、请求、测试注册表、预算、changeset、类型、单元）。
- 单元测试：Vue 130 通过；React 81 通过；Tailwind 契约 4 通过。
- 浏览器：React parity 6 通过，64 个适配器全部挂载；20 个页面在 Solid / Frosted / Glass × Light / Dark 下均可渲染且无 page error。
- 矩阵从 45 增至 64 个公开组件；二十项均为 `consumer-validation`，未提前标记 Stable。
- Playground 居中：示例根容器统一使用 `mx-auto`，标签行使用 `justify-center`；单组件示例实测舞台水平偏差 6px（滚动条宽度差），不再左对齐。TOC 采用居中双栏场景，目录列按阅读结构靠左。

基线说明：工作期间上游产生提交 `ec985d3`（Glass 边缘稳定化与测试目录重组）。该提交带入两处 `test.skip(testInfo.project.use.hasTouch)` 类型错误和一处 `field.css` 的 `color-mix` 契约失败；本任务做了最小修正（`Boolean(...)` 与把 Glass 字段交互填充下沉到 Tokens 的 `--neoverse-glass-field-interaction-fill`），未改动其行为。

## 后续修订

- 下拉面板最初未带材质类，只使用 `.ui-overlay-panel` 基础样式；已补 `getSurfaceClass('auto', 'overlay')`、`data-surface` 与组件级玻璃光泽伪元素。未使用任何预览背景装饰。
- MultiSelect 增加字段高度过渡、标签进出场与值变化后的浮层重定位，消除添加/移除标签时的布局跳动。
- 用户并行加入的 Sidebar/TOC 选中板（`attachSelectionPlate`）已接入 Motion 构建，并修正了 Window 收窄与测试元素类型。

## 风险与边界

- `display` 目录在 Batch A 后达到 19 个源文件，仍在 25 个硬上限内；Batch B 后需重新评估是否拆分内容类目录。
- 新组件先标记 `consumer-validation`，不因 Playground 示例晋升 Stable；React runtime 仅在真实 fixture 覆盖后标记 validated。
- 不引入 Shiki、TanStack Table 等依赖；CodeBlock 接受已高亮的 `data-token` 内容，DataTable 使用自有排序 / 分页纯函数，保留后续替换空间。
- 视觉验收以浅色 / 深色、三种材质作用域和键盘焦点为准，不以截图基线替代真实交互检查。
