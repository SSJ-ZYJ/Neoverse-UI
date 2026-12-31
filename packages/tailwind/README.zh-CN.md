# @neoverse-ui/tailwind

[English](README.md)

<!-- Source: packages/tailwind/README.md -->
<!-- Source-SHA256: cea6f45ce3f077183c6448dfe5a59a4c92bcdfe344019bc2d6cbc63c155c29dc -->

## 选择样式入口

| 使用场景 | 样式入口 |
| --- | --- |
| 使用 Vue 或 React 组件，不自行编译 Tailwind | 引入一次 [Vue](../vue/README.zh-CN.md) 或 [React](../react/README.zh-CN.md) 的 `index.css`。两者都加载编译好的 `@neoverse-ui/tailwind/index.css`。 |
| 在已有的 Tailwind CSS 4 项目中使用语义工具类 | 按下文编译 `@neoverse-ui/tailwind/theme.css`，**不要再引入 `index.css`**。 |
| 只需要文章排版 | 使用 `@neoverse-ui/tailwind/prose.css`，给正文容器添加 `.neoverse-prose`。 |

## 检查消费项目源码和样式

将 `@neoverse-ui/tailwind` 作为直接依赖，在消费项目根目录运行以下命令，无需检出 Neoverse-UI 仓库。

```sh
bun run neoverse-ui-boundary
bun run neoverse-ui-boundary --source-only
```

命令扫描 `app` 或 `src`，逐条报告违规文件、行号和规则名。完整检查还会验证 Disclosure 正向特性查询能否在 Nuxt 生产环境的 PostCSS 处理后保留。非 Nuxt 项目需安装 PostCSS 和 Autoprefixer。使用 `--source` 指定其他源码目录，或用 `--css` 指定构建后的样式表来替代包内的 `index.css`。

## Tailwind CSS 4

如果项目已经使用 Tailwind CSS 4，除了框架组件包，还要把主题包加入项目的直接依赖：

```sh
bun add @neoverse-ui/tailwind
```

在 `src/app.css` 中保留一次 Tailwind 导入，再引入主题。以下示例假设 `node_modules` 和 `src` 在同一级目录，项目使用 Vue：

```css
@import 'tailwindcss';
@import '@neoverse-ui/tailwind/theme.css';

@source '../node_modules/@neoverse-ui/vue/dist';
```

React 项目把上面的 `@source` 一行**替换为**：

```css
@source '../node_modules/@neoverse-ui/react/dist';
```

在应用入口引入一次 `src/app.css`。`@source` 的路径相对于这份样式表，目录结构不同时请相应调整。Tailwind 默认扫描应用源码，但会跳过 `node_modules`，因此要显式指定组件包目录。

主题已经引入 `components.css`、Motion 和 Tokens，无需重复导入。请用 Tailwind 编译主题，不要在 HTML 中直接链接主题文件。要检查工具类是否生成，可以给原生元素添加 `class="bg-surface-raised text-primary rounded-control"`（React 使用 `className`）。

## 文档背景

画布底色由 `html` 绘制。透明的 `body` 将环境光渐变交给固定在视口内、不参与交互的 `body::before` 图层绘制。在 `body` 上覆盖 `background-image` 可替换渐变，设为 `none` 可隐藏渐变。自定义底色应设置在 `html` 上，不透明的 `body` 会遮住环境光。应用已使用该伪元素或需要用 `background` 简写时，设置 `<body data-neoverse-ambient="none">`，自行控制图层和背景尺寸。

## 键盘焦点

原生控件、链接与 `[tabindex]` 元素沿用 `UiButton` 的键盘焦点环。其他可聚焦元素可使用 `.ui-focus-ring`。通过局部设置 `--neoverse-focus-ring-width`、`--neoverse-focus-ring-offset` 和 `--neoverse-color-focus-ring` 调整外观。调用 `@neoverse-ui/overlay-runtime` 的 `installFocusModality(document)` 可在指针按下时清除残留的键盘焦点环。强制颜色模式使用 `Highlight`。

如需仅在键盘聚焦时增加装饰，可在 Tailwind 主题下使用 `ui-focus-visible:underline` 或 `@variant ui-focus-visible`。在作用域样式表中添加 `@reference "@neoverse-ui/tailwind/theme.css";` 即可使用该变体，不会重复输出主题。

## 材质与层次

在容器上设置 `data-neoverse-material="solid"`、`"frosted"` 或 `"glass"`。自动选择材质的表面跟随最近的设置。作用范围和回退规则见[共享材质解析](../../docs/zh-CN/architecture/material-standards.md#共享材质解析)。凹槽或嵌入的预览框可使用 `.ui-surface-well`。

预览框可用 `.ui-surface-rim` 绘制柔和的玻璃边缘，不叠加第二层背景模糊。`.ui-shadow-panel` 只应用当前材质的面板阴影。`.ui-bg-solid-canvas` 提供实体对照背景，不改变子元素的材质。

在滚动容器上设置 `data-neoverse-glass-edge-pass="css"`，可让其内部表面改用 CSS 玻璃边缘，同时其他区域继续使用 `@neoverse-ui/glass-runtime`；Tailwind 与 Glass Runtime 版本需配套。

极光玻璃卡片内的长表格可在 `UiTable` 上设置 `glassNesting="inherit"`（Vue：`glass-nesting="inherit"`）。挂载 Glass Runtime 后，卡片在文档滚动期间保留底色和阴影，停稳后恢复背景采样。详见[长表格滚动](../../docs/zh-CN/architecture/material-standards.md#长表格和卡片列表滚动时闪烁漏绘)。

用按钮或链接作为交互表面时，给它添加 `.ui-surface-interactive`。表面在悬停时上移，按下时缩小。开启减少动效后，表面的位置和尺寸保持不变，仍保留阴影变化和键盘焦点环。

## 滚动条

使用 `UiScrollbar` 提供浮层滚动条。省略 `target` 时控制文档滚动，传入滚动元素时控制局部滚动。未启用浮层时，浏览器显示原生滚动条。

侧栏、菜单、命令结果、选择框和组合框的选项列表、年份网格仅在内容纵向溢出时为右侧滚动条留出空间。滑块淡出时仍保留这段空间，避免列表项移动。

如果自定义列表在筛选后不再溢出时仍需保持行宽稳定，请把 `ui-scrollbar-gutter` 加在滚动元素上，而不是滚动条上。普通阅读区域无需添加。

## 正文与标题

`.neoverse-prose` 覆盖语义标题、嵌套列表、定义列表、行内代码、引用、表格与题注、折叠内容、媒体、键盘提示、标记与缩写状态。六个标题层级共用同一字重与行高，字号依次由 `--neoverse-prose-heading-h1-size` 到 `--neoverse-prose-heading-h6-size` 控制，因此 Markdown 标题不会与界面标题角色混用。加粗、倾斜、加粗倾斜、行内代码、删除线与链接共用同一层样式；链接内的加粗或删除文本沿用链接颜色。它有意不负责行宽，应与 `max-w-reading` 或 `max-w-reading-wide` 等语义布局角色配合，使排版与页面构图保持独立。

将 `.ui-section-title` 添加到原生标题或指标标签，前置 SVG 即可获得图标底色。`.ui-section-title--success` 和 `.ui-section-title--neutral` 只调整配色，不会让标题变为控件。相关操作使用独立的按钮或链接。

## 资料卡预览

预览头像时，用 `.ui-profile-avatar` 包裹 `UiAvatar`，并给外层指定与资料卡相同的 `data-tone`。加载时可用 `.ui-profile-card[data-layout]`、`.ui-profile-card__body`、`.ui-profile-card__name`、`.ui-profile-card__description` 和 `.ui-profile-card__actions` 布置骨架，无需传入账号信息。

## 悬停反馈

Neoverse UI 内置控件已自带反馈，无需叠加第二层底色。自定义链接或列表行只需给交互元素本身加一个类。主题、编译后的样式包以及 Vue 和 React 的 CSS 入口都已包含这些样式。链接目标、事件处理和无障碍名称仍由原元素负责。

```html
<footer>
  <a class="ui-hover-link" href="/privacy">隐私政策</a>
</footer>
<p>请阅读<a class="ui-hover-underline" href="/guide">使用指南</a>。</p>
<button class="ui-hover-wash" type="submit">保存</button>
```

- `.ui-hover-link` 默认继承所在行的文字颜色。悬停或键盘聚焦时显示圆角底板，文字切换为主文本色，按下时底板加深。扩大命中区不改变词距，长标签可换行。页脚中的链接和 `<NuxtLink>` 可直接使用，无需借用 `.ui-breadcrumb__link`。
- `.ui-hover-underline` 为单个链接应用正文链接色和逐行显示的圆头下划线，不改变容器的排版。
- `.ui-hover-wash` 为已有列表行或按钮添加轻量底色，不设置尺寸、圆角或文字颜色。

React 使用 `className`。链接底板和行底色占用 `::after`，请为它们留出空间。仅支持悬停的指针触发悬停效果。键盘聚焦时保留共享焦点环，触屏按下时提供反馈，减少动效模式下关闭过渡。`disabled` 和 `aria-disabled="true"` 会停用反馈；使用后者时，消费端仍需阻止激活。

架构与贡献说明见 [Neoverse-UI 仓库](https://github.com/SSJ-ZYJ/Neoverse-UI)。