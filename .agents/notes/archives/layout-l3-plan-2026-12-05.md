# Neoverse-UI 0.6.0 L3：声明式页面布局实施计划

Status: historical

已完成，替代记录为[应用页面壳验收](layout-l3-2026-12-05.md)。

基线：本地 dev 已包含 L1/L2（dc8e0da）和后续文档提交（ee0cb03）。当前工作区还有组合场景、布局示例、Vue 布局和开发热更新改动。它们不属于 L3 起步改动，不覆盖、不暂存。原路线见[页面布局规划](https://chatgpt.com/c/6b13bbb3-6c6c-83ec-b50f-1a7edb00e7be?messageId=b29398c0-d708-423a-bee8-77036850f18a)；已验证的原语及容器契约见[架构文档](../../../docs/architecture/README.md#responsive-layout-primitives)。

## 第一刀：页面区域壳

- 先做一个可独立交付的 `UiAppShell`：页头、主导航侧栏、主内容、辅助栏、页脚。Vue 用具名插槽，React 用具名内容属性和默认内容；占位区域省略，没有侧栏就不给它留空列。组件排列区域，不接管路由、身份、数据或侧栏状态。
- 采用 CSS Grid 与共享 token。窄态按源顺序堆叠，宽态才并列；先使用既有视口断点，不在内部再定义一套容器尺寸策略。主列可收缩，区域自身保留最小可用宽度；避免全局锁定高度、强制子区域滚动或在外壳新增裁剪。
- 页面地标和跳转目标继续由内容方提供，以免已有 `main`、页头或页脚被双重包装。布局改变不切换渲染分支、不重挂输入组件。复用现有 UiSidebar、UiDrawer、UiDock 和 UiScrollArea 作为内容，不把折叠、抽屉或顶层定位的逻辑搬进外壳。
- 共用样式放 Tailwind，Vue 与 React 保持同一套区域和状态语义。只有确有新数值契约才改 Tokens；不建 packages/layout、不引入 Schema、不调整材质算法。

## 动效是兼容条件，不是默认行为

窗口变窄或变宽时只由 CSS 重排，L3 不加 ResizeObserver、全局过渡或新动效引擎。继续保留现有的布局交接地标。真正替换骨架与内容时，仍由调用方复用现有 captureLayoutHandoff / reconcileLayoutHandoff；同一批节点移动时，后续单独评估 attachLayoutReflow 是否适合，不能把为有变化的结果区域设计的观察器直接套到整个页面。导航、浮层与 Glass 的现有行为不能被外壳改变。

## 验收顺序

1. 先在 Playground 新增独立的页面壳示例，不改正在修改的组合场景。提供同一份可操作内容，显示窄／宽布局如何改变；不以孤立字母或裸测试节点充当示例。
2. 两套适配器分别验无侧栏、单侧栏、双侧栏；对照 320px、关键断点前后与宽屏。在 SSR 首帧和水合后检查地标、焦点顺序、内容顺序、水平溢出。在调整宽度前先填写输入，验证内容、焦点和滚动位置不丢失。检查窄／宽下已有浮层不被裁剪，Reduced Motion 不触发布局动效。
3. 真实消费先用 XCA-Portal 的隔离副本：其 `app/layouts/default.vue` 已有页头、`main#main-content`、页脚和传送到 body 的 UiScrollbar，正好验证不引入双 main、不改滚动和跳转目标。保留首页专用的壳样式。
4. 再用 Neoverse 的隔离副本做压力验证：从 `app/pages/focus.vue` 与 `FocusSection.vue` 检查主内容和右侧检查面板，保留既有骨架交接、固定 Dock 和专用轨道比。若通用外壳无法直接替换，记录缺口，不为了展示接入而改写页面样式。保留此前 Pulse 的 L2 容器查询验收。
5. 只跑改动对应的包与 DOM 回归，再在 Chromium、Firefox、WebKit 跑新增的定向浏览器用例。试点用本地公开包形态，正式消费仓库、Git 历史和发布都不在本阶段的默认改动范围内。
