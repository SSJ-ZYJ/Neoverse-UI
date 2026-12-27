# @neoverse-ui/tailwind

[English](README.md)

<!-- Source: packages/tailwind/README.md -->
<!-- Source-SHA256: 749b55d4acecdb68b1bcf4e1d535b7d606d961c0eec56f87499219596e55f182 -->

Neoverse-UI 的 Tailwind CSS v4 语义主题与组件样式。

```sh
bun add @neoverse-ui/tailwind
```

参与 Tailwind 构建时，导入共享主题并扫描应用源码：

```css
@import 'tailwindcss';
@import '@neoverse-ui/tailwind/theme.css';

@source './src';
```

此包还导出 `@neoverse-ui/tailwind/index.css` 作为编译后的消费端样式包，导出 `@neoverse-ui/tailwind/components.css` 作为组件选择器门面，并导出 `@neoverse-ui/tailwind/prose.css` 作为共享的 `.neoverse-prose` 阅读语义。

原生控件、链接与 `[tabindex]` 元素沿用 `UiButton` 的键盘焦点环。其他可聚焦元素可使用 `.ui-focus-ring`。通过局部设置 `--neoverse-focus-ring-width`、`--neoverse-focus-ring-offset` 和 `--neoverse-color-focus-ring` 调整外观。调用 `@neoverse-ui/overlay-runtime` 的 `installFocusModality(document)` 可在指针按下时清除残留的键盘焦点环。强制颜色模式使用 `Highlight`。

如需仅在键盘聚焦时增加装饰，可在 Tailwind 主题下使用 `ui-focus-visible:underline` 或 `@variant ui-focus-visible`。在作用域样式表中添加 `@reference "@neoverse-ui/tailwind/theme.css";` 即可使用该变体，不会重复输出主题。

表面配方通过对称的 CSS `@scope` 边界，从最近的 `data-neoverse-material` 作用域（`solid`、`frosted` 或 `glass`）自动解析全部七种 `SurfaceRole`（`control`、`panel`、`group`、`field`、`overlay`、`compactOverlay`、`table`），提供不透明回退、磨砂嵌套去重模糊以及减少透明度与强制颜色支持。需要清晰对比度的嵌入式滑道、曲线框或预览底槽可使用 `.ui-surface-well`，在三种材质下保持一致层次。

预览框可用 `.ui-surface-rim` 绘制柔和的玻璃边缘，不叠加第二层背景模糊。`.ui-shadow-panel` 只应用当前材质的面板阴影。`.ui-bg-solid-canvas` 提供实体对照背景，不改变子元素的材质。

在滚动容器上设置 `data-neoverse-glass-edge-pass="css"`，可让其内部表面改用 CSS 玻璃边缘，同时其他区域继续使用 `@neoverse-ui/glass-runtime`；Tailwind 与 Glass Runtime 版本需配套。

在 `<html>` 或滚动容器上添加 `.scrollbar-immersive` 即可启用共享的沉浸式滚动条。轨道会通过 `--neoverse-scrollbar-immersive-track-margin` 沿滚动轴向内退让，避免滑块两端超出容器圆角（大圆角 `rounded-panel` 容器可按需覆写）。任何 `scrollbar-width` / `scrollbar-color` 回退声明都必须置于 `@supports not selector(::-webkit-scrollbar)` 之内，以免 Chromium 禁掉自定义滚动条伪元素。

`.neoverse-prose` 覆盖语义标题、嵌套列表、定义列表、行内代码、引用、表格与题注、折叠内容、媒体、键盘提示、标记与缩写状态。六个标题层级共用同一字重与行高，字号依次由 `--neoverse-prose-heading-h1-size` 到 `--neoverse-prose-heading-h6-size` 控制，因此 Markdown 标题不会与界面标题角色混用。加粗、倾斜、加粗倾斜、行内代码、删除线与链接共用同一层样式；链接内的加粗或删除文本沿用链接颜色。它有意不负责行宽，应与 `max-w-reading` 或 `max-w-reading-wide` 等语义布局角色配合，使排版与页面构图保持独立。

将 `.ui-section-title` 添加到原生标题或指标标签，前置 SVG 即可获得图标底色。`.ui-section-title--success` 和 `.ui-section-title--neutral` 只调整配色，不会让标题变为控件。相关操作使用独立的按钮或链接。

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