# 组合场景复用审计与死代码筛查（2026-12-01）

Status: historical
Date: 2026-12-01

## 范围

`apps/playground/src/catalogue/compositions/` 下的场景、`SceneSection` 画廊、组合页与相关 `Playground` 样式。目标是确认每个场景都组合公共组件或共享原语，而不是在场景内重建组件。

## 发现与修复

1. **正文阅读组合**：代码块是手写的 tablist、复制按钮和 `<pre>`，与 `UiCodeBlock` 的 DOM、键盘行为、复制反馈重复。改用 `appearance="stacked"` 的多语言 `UiCodeBlock`；正文改用 `UiProse`；表格容器改用 `UiSurface surface="none"`。删除场景内重复标题（页面与 `SceneSection` 已提供标题）、硬编码的 `#composition-reading` 和未被读取的 `id` prop。
2. **文档导航组**：场景复制了 `UiSidebar` 的 selection track、`ui-navigation-selection` 标记和 `attachSelectionPlate` 生命周期，还用 Tailwind 类覆盖 `UiNavigationItem` 的视觉。改为挂载 `UiSidebar`，由组件拥有选中板、折叠状态和导航项；场景只提供分组标题、数量徽标和条目内容。
3. **项目卡片**：原生 `<progress>` 与 39 行平台进度条覆写样式改为一枚 `UiProgress`；百分比标签仍由场景按 locale 格式化。
4. **死代码**：删除无引用的 `isDocsModule` / `DocsLabModule`，收回 `contractStateIds`、`contractCheckIds`、`ComponentContract` 的导出；删除无引用的 `.playground-specimen-grid`、`.playground-refraction-preview`、`.playground-refraction-scene` 和 `playground-data-disclosure` 类名。
5. **token 规模超限**：`packages/tokens/src/semantic/effects.css` 605 行，按“效果原语 / 材质效果组合 / 降级回退”拆为 `effects.css`（131 行）、`material-effects.css`（392 行）、`effect-fallbacks.css`（94 行）。`copy-css.ts` 按原级联顺序拼接三个文件；读取 `effects.css` 的 token 与 Glass 测试改读对应新文件，`material-standards.md` 的 StatusIndicator 来源同步更新。
6. **Tailwind 半径门禁**：Sidebar 示例的 `rounded-none` 改为 `rounded-[var(--neoverse-radius-none)]`，生成值与 0 半径一致。
7. **组件内 color-mix**：`choice.css` 的 rest hover 配方移入 `effects.css` 的 `--neoverse-effect-choice-rest-hover-field`，组件 token 只做别名；深浅主题下与旧公式的 computed color 完全一致。
8. **滚动区域 0px**：`scroll-area.css` 的三处 `0px` 改为 `var(--neoverse-space-0)`，computed 值仍为 `0px`；滚动视口与共享方向的 Biome 误报使用带原因的定向抑制，`rounded-none` 与两处渐变方向不再报错。

## 保留的原生标记

`content/CodeBlockExample.vue` 与 `foundations/ProseExample.vue` 的 `<pre>` 演示服务端 Markdown 输出，不是组件示例；`catalogue/content/CalloutExample.vue` 演示 GFM `.neoverse-callout` 选择器，没有对应公共组件；`GiscusTheme.vue` 在隔离 iframe 中渲染 Giscus 自身的 DOM。以上场景保持原生标记。

## 门禁状态

`bun run lint:biome`、`lint:text`、`lint:language`、`check:docs`、`check:budgets`、`lint:style`、`lint:tailwind`、`check:contracts`、`check:changesets` 与 `bun run test` 均通过。Biome 仍报告既有样式类 warning（`noDescendingSpecificity` 等），但没有 error。

## 验证

- `bun run build`、`bun run typecheck:only`、`bun run test`（全仓库）通过。
- `bun run check:budgets` 通过；拆分后的三个文件均低于 400 行软阈值，声明序列与拆分前逐行一致。
- `@neoverse-ui/tokens` 50 passed；`@neoverse-ui/tailwind` 4 passed；`@neoverse-ui/glass-runtime` 188 passed。
- `scroll-area.spec.ts` 桌面 6 passed；Sidebar 选择块、组合场景、表格几何、框架画廊、演示链接与深链用例通过。
- 浏览器实测：Sidebar 圆角 `0px`；choice hover 在 light/dark 下与旧公式 computed color 相等；滚动轨道 `0rem`、渐隐底偏移 `0px`、视口 `tabindex="0"`。
- 手动核对 light/dark、en/zh、1440px 与 390px 截图，确认代码块、侧栏折叠、进度条与表格列宽。
