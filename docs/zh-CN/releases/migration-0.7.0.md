# 从 0.6.x 迁移到 0.7.0

Status: adopted

[English](../../releases/migration-0.7.0.md)

<!-- Source: docs/releases/migration-0.7.0.md -->
<!-- Source-SHA256: bbb68d35f0a0673ca57a31ea7d401bbd075a58d39fe4b7faacbd1dae288bd5ab -->

**0.7.0 是候选版本，尚未发布到 npm。** 请按[各包版本表](../../releases/release-0.7.0.md#coordinated-versions)规划升级。新版本发布前，生产环境继续使用 [0.6.1 对应的已发布版本](../../releases/release-0.6.1.md)。从 0.5.x 升级时，先按 [0.6.0 迁移指南](migration-0.6.0.md)完成迁移。

## 更新项目使用的依赖

1. 正式发布后，一起升级适配器和消费项目直接导入的 `@neoverse-ui/*` 包，一次更新锁文件。`^0.6.1` 这样的版本范围不包含 `0.7.0`。只使用适配器的项目不必单独安装间接依赖。
2. 只保留一个 CSS 入口：使用适配器的 `index.css`，或[自行编译 Tailwind CSS 4](../../../packages/tailwind/README.zh-CN.md#tailwind-css-4)，不要同时加载两套样式。自行编译时，使用配套的 Tokens 和 Tailwind 版本重新构建。项目若使用可选的 Glass Runtime，也要同步升级。
3. 检查实际解析的依赖树，确认依赖覆盖配置没有强制使用旧版运行时或样式包。先运行消费项目的类型检查和生产构建，再检查页面效果。

## 检查默认行为变化

| 消费项目依赖的行为 | 迁移方法 |
| --- | --- |
| 使用极光玻璃 `UiSurface` 的圆角裁剪子内容 | 现在默认允许内容溢出。设置 `contentOverflow="clip"` 可同时裁剪内容与阴影。若需保留阴影，只裁剪内层内容容器。 |
| 列表自行处理 `UiTag` 的移除动画 | 独立标签现在会等离场动画结束后再触发 `remove`（Vue）或调用 `onRemove`（React）。父级负责离场时，在标签上设置 `data-neoverse-managed-exit=""`，即可立即收到移除请求。减少动效时无需等待。 |
| 在内嵌浏览器中使用自定义文档滚动条 | 在可识别的应用内浏览器和移动端 WebView 中，`UiScrollbar` 改用原生滚动条。其他宿主需要相同行为时，设置 `nativeOnly`。不要在这些宿主中全局隐藏原生滚动条。 |
| 控件自行处理尺寸动效 | `attachLayoutSizeMotion` 现在默认观察影响尺寸的属性。用 `exclude` 排除自行处理动效的子树，或用 `attributes` 替换观察列表。默认排除侧栏导航项和允许换行的导航行。 |
| 为挂载到其他位置的浮层单独指定材质 | 浮层继承触发控件的材质。先检查局部材质范围内打开的菜单，再移除把页面主题复制到浮层的覆盖规则。 |

`UiScrollbar` 在导航和文档高度变化时自动刷新。只在需要显式刷新时保留 `refreshKey`。仅当自定义滚动条只在客户端挂载且始终隐藏原生滚动条时，才在服务端输出的 `head` 中内联 `scrollbarCriticalCss`。模态层锁定文档时，自定义滚动条会隐藏并中止拖动，最后一层解除锁定后恢复显示。

## 检查组件封装中的类型

- 如果代码穷举了 `UiSegmentedControl` 的 `variant`，请补上 `icon-label`。如果穷举了 `UiToast` 的 `presentation`，请补上 `action-only`。后者将消息显示为按钮，默认不自动关闭。重复通知需要重新计时时，更新 `resetKey`。
- `UiPagination` 的 `totalPages` 现在可选。使用页码导航时继续传入总页数。总页数未知时，省略它并传入 `hasPrevious` 和 `hasNext`。参与计算前，先确认总页数有值。
- 使用 `UiNumberInput` 的受控 `draft` 时，分别保存原始文本和数值。草稿无效时，数值为 `null`。不要在每次编辑时用上一个有效数值覆盖草稿。

## 按需替换项目内的补丁

- 给 `UiSegmentedControl` 设置 `stretch` 让选项等宽，给 `UiNavigationItem` 设置 `wrapLabel` 让长标签换行。行内 `UiDock` 切换语言时更新 `widthMotionKey`。窄容器中的 `UiTable` 可设置 `stacked`，并为各单元格提供本地化的 `data-label`。
- 非交互式提示可按[提示表面指南](../architecture/overlay-contract.md#提示表面)将 `useAnchoredTooltip()` 返回的属性分别传给触发控件和 `UiTooltipSurface`。关闭菜单后若要截取页面快照，先等待 [Overlay Runtime](../../../packages/overlay-runtime/README.zh-CN.md) 的 `waitForOverlayExit(document)` 返回。仅在结果为 `closed` 时截取；`open` 和 `aborted` 都不能说明浮层已退出。
- 在采用旧版 CSS 缩放行为的内嵌 Chromium 中，在客户端挂载控件前调用 Overlay Runtime 的 `installCssZoomGeometry(window)`，不要在服务端渲染时调用。仅当极光玻璃边缘只可能被受跟踪的表面和显式标记的遮挡元素覆盖时，才使用 [`surfaceOcclusionProps`](../../../packages/glass-runtime/README.zh-CN.md)。

## 验证升级结果

1. 在深浅两种主题下检查圆角图片、较高的极光玻璃面板和覆盖控件的对话框。减少透明度时应恢复不透明填充，强制颜色模式下应保留可见的焦点指示。
2. 分别在正常动效和减少动效下移除标签，确认每次操作只移除一次。切换语言的同时更改选中项，检查最终的标签和指示器位置。
3. 从缩略图打开图片预览，按 Escape 关闭，检查焦点和页面滚动位置。在 WebView 中确认宿主滚动条仍可使用。
4. 如果采用[时间输入](../architecture/form-control-contract.md#时间输入)，Vue 使用 `v-model`，React 使用 `value` 和 `onValueChange`，均绑定字符串。键入时可能收到尚未输入完整的值。确认 Enter 将滚轮草稿提交为 `HH:mm`，Escape 放弃草稿并保留原值。
