# 迁移到 0.6.0（布局、动效与组件扩展）

Status: adopted

[English](../../releases/migration-0.6.0.md)

<!-- Source: docs/releases/migration-0.6.0.md -->
<!-- Source-SHA256: ff4df17cc61cd06e42f28f7f96665d2e4ab3fa404b88d773d17f7422f6629d08 -->

Neoverse-UI 0.6.0 发布线新增 CSS 优先的布局系统、声明式动效与三个组件。本次发布没有破坏性公开 API 变更：既有导入、prop、Token 与 CSS 变量名保持原有含义。由于适配器依赖共享 Tokens、Tailwind、Motion 与 Overlay Runtime 的变更，应同步升级所有直接消费的 `@neoverse-ui/*` 包。各包独立版本管理，请使用 [0.6.0 发布记录](../../releases/release-0.6.0.md) 中的协调版本表，不要给每个依赖都指定 `0.6.0`。

## 协调版本

| 包 | 发布版本 |
| --- | --- |
| Tokens、Tailwind、Overlay Runtime | 0.5.0 |
| Motion | 0.4.0 |
| Glass Runtime | 0.3.1 |
| Vue、React | 0.6.0 |
| Giscus Theme | 0.2.1（未变） |

## 可采纳的新增能力

- **布局原语**：`UiGrid`、`UiGridItem`、`UiStack`、`UiContainer`、`UiSplitPane` 与 `UiAppShell` 是 Vue 与 React 中的无材质布局封装。`UiGrid` 与 `UiStack` 接受 `base`/`sm`/`md`/`lg`/`xl`/`2xl` 响应式取值，并可通过 `UiContainer` 的 `queryScope` 与后代上的 `responsiveTo="container"` 选择启用命名 `nv-layout` 容器查询。
- **声明式动效**：`UiReveal`、`UiStagger` 与 `UiCollapse` 封装 SSR 安全的 `attachScrollReveal`、`applyMotionStagger` 与 `animateDisclosure` 原语。`attachScopedLayoutReflow`（以及 Vue/React 的 `useScopedLayoutReflow`）只为显式选择的保留布局项播放位移；两端均提供 `useSharedElementTransition`（含 `sharedElementAttrs`）与 `useLayoutWidthMotion`。
- **树、轮播与文件上传**：`UiTree` 实现 WAI-ARIA TreeView 键盘契约；`UiCarousel` 使用 CSS 滚动捕捉并支持循环翻页；`UiFileUpload` 覆盖原生选择、拖放与客户端校验，上传传输仍归消费项目负责。
- **共享指示器与拖动运行时**：`@neoverse-ui/motion` 导出 `attachControlSurfaceIndicator`，用于 Dock/ControlSurface 的导航标记与选中底板。`SelectionIndicatorOptions` 与 `SelectionPlateOptions` 接受 `draggable`；Dock、Sidebar、Tabs 与 SegmentedControl 跟随指针拖动，并在释放时于最近启用目标上落定一次。

## 无 API 移除的行为变化

- `UiStatCard` 及其他自动表面已默认使用 `surface="auto"`；显式 `surface="glass-elevated"` 仍然有效。
- `UiSegmentedControl` 不再提供 `loading` 状态；请使用 `disabled` 与消费项目自己的忙碌提示。
- 深色极光玻璃表单字段使用中性灰调；深色 Tabs、Pagination 与 SegmentedControl 的选中底色跟随共享深色玻璃配色。
- 外观切换快照、浮层揭示、折叠动效与图片预览飞行动画在主题切换、缩放祖先以及不支持顶层离场过渡的引擎中保持几何与比例。

## 验证顺序

1. 同步升级所有直接消费的 `@neoverse-ui/*` 包，刷新锁文件或本地同步产物。
2. 在 Windows 与 Linux 环境运行消费端类型检查与生产构建。
3. 验证新增布局原语与动效封装的 SSR 输出与客户端 Hydration，并覆盖减少动效与无 JavaScript 回退。
4. 在浅色与深色主题下检查导航、表单、浮层、终端与新增组件，并覆盖减少动效、减少透明度与强制颜色。
5. 当容器使用 `data-neoverse-glass-edge-pass="css"` 且 Tailwind 与 Glass Runtime 版本配套时，确认滚动内容上的玻璃边缘保持贴合。
