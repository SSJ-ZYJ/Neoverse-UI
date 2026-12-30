# @neoverse-ui/react

[English](README.md)

<!-- Source: packages/react/README.md -->
<!-- Source-SHA256: 6a287927a0603f829848cc42d852a3b17f34c895242554701606ff42be8e72dd -->

## 在 React 项目中安装

`react` 和 `react-dom` 都需要 19.x 版本。React 与 Vue 提供相同的[公开组件](../../docs/architecture/README.md#vue-components)，[状态和事件绑定](../../docs/architecture/framework-parity.md)沿用 React 的写法。

```sh
bun add @neoverse-ui/react
```

在 `src/main.tsx` 或框架的根布局中引入一次编译好的样式：

```ts
import '@neoverse-ui/react/index.css';
```

在 `.tsx` 文件中按名称导入用到的组件：

```tsx
import { UiCard } from '@neoverse-ui/react';

export default function Settings() {
  return <UiCard>项目设置</UiCard>;
}
```

样式表包含共享样式变量、动效、材质和组件所需的工具类。如果项目自行编译 [Tailwind CSS 4 主题](../tailwind/README.zh-CN.md#tailwind-css-4)，请省略 `index.css`。

静态内容可以在服务端渲染。使用 React Server Components 时，在管理状态、使用 hook 或处理事件的模块顶部添加 `'use client';`。

[交互式表单示例](../../README.zh-CN.md#react) · [主题与材质](../../README.zh-CN.md#主题与材质) · [极光玻璃层级的本地化名称](../tokens/README.zh-CN.md#极光玻璃)

## 布局与动效

React 与 Vue 共享 CSS 优先的布局原语 `UiGrid`、`UiGridItem`、`UiStack`、`UiContainer`、`UiSplitPane` 与 `UiAppShell`，以及声明式动效封装 `UiReveal`、`UiStagger` 与 `UiCollapse`。两端同时导出 `useScopedLayoutReflow`、`useSharedElementTransition`（含 `sharedElementAttrs`）与 `useLayoutWidthMotion`；详见[架构](../../docs/architecture/README.md#responsive-layout-primitives)与 [Motion](../motion/README.zh-CN.md)。

## 表单与浮层

```tsx
<UiField controlId="email" label="Email" description="Release notifications" message={emailError} required>
  {(controlAttrs) => (
    <UiInput {...controlAttrs} type="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} validation={emailError ? 'error' : 'none'} />
  )}
</UiField>

<UiCheckbox checked={notifications} onCheckedChange={setNotifications} name="notifications">
  Release notifications
</UiCheckbox>
<UiPopover trigger="Details" ariaLabel="Project details"><p>Project details</p></UiPopover>
<UiDropdownMenu trigger="Actions" ariaLabel="Project actions" items={actions} onSelect={onAction} />
```

Field 的函数子节点接收 `UiFieldControlAttrs`：传入的控件 ID、用于已渲染描述/消息的 `aria-describedby`，以及启用时的原生 `required`/`disabled` 标记。`descriptionId` / `messageId` 可覆盖 SSR 稳定默认值。把这些属性展开到控件上，并显式合并消费项目的描述 ID。普通子节点继续工作，不会被自动改写。Field 不校验值，也不重置受控状态。

Checkbox/Switch 接受原生 `checked/defaultChecked/onChange` 以及 `onCheckedChange`；RadioGroup 使用 `value/defaultValue/onValueChange`。受控表单重置必须同步消费项目状态；非受控原生选择控件保留浏览器重置行为。`readOnly` 阻止值变化，但保持可聚焦。

`UiInput type="number"` 渲染主题化增减按钮，同时保留原生数字输入、键盘方向键与 `min`/`max`/`step` 约束。`incrementLabel` 与 `decrementLabel` 本地化其无障碍名称（默认：`Increase value` / `Decrease value`）。按钮变化触发原生 input/change 事件以及受控 `onChange` 更新。使用 `step="any"` 时，按钮按 1 改变值并保留小数部分。禁用与只读输入会同时禁用两个按钮；转发的 ref 仍指向输入元素。

`UiTimePicker` 通过 `value` 和 `onValueChange` 绑定 24 小时制时间字符串。详见[时间输入](../../docs/zh-CN/architecture/form-control-contract.md#时间输入)。

`UiSearchBox` 使用 `value` 和 `onValueChange` 绑定查询词，通过 `filters` 接收筛选控件。详见[搜索组合](../../docs/zh-CN/architecture/form-control-contract.md#搜索组合)。

Popover 是非模态的；DropdownMenu 提供菜单键盘导航。两者都接受 `open/defaultOpen/onOpenChange`、禁用状态与放置方式，并与 Select 共享 Overlay Runtime。

```tsx
import { UiAction } from '@neoverse-ui/react';

<UiAction href="/docs">Open docs</UiAction>
```

对框架路由组件使用 `asChild`，让路由器保留导航所有权，同时由 Neoverse-UI 负责控件几何、材质、状态与焦点样式。

## Dock

`UiDock` 是可复用的浮动导航外壳。通过 `children` 传入导航内容，通过 `trailing` 传入可选的模式/语言控件；路由数据与激活状态仍由消费项目持有。`navigationIndicator` 默认是 `true`，使用与 `UiControlSurface` 相同的实测共享指示器。`shape` 为 `rounded`（默认）或 `pill`，外壳、导航项与移动中的选中底板保持同形；纵向导航使用 `UiSidebar`。用 `UiNavigationItem` 子节点提供激活标记。

底部导航可在 `UiDock` 上设置 `layout="stacked"`，通过 `UiNavigationItem` 的 `icon` 属性传入图标。各项等宽，图标在上、文字在下。可设置导航栏宽度来填满容器，也可让它随入口数量增宽。默认的 `inline` 布局保留图标与文字左右排列的方式。

```tsx
<UiDock aria-label="Primary navigation" trailing={<LanguageControl />}>
  {navigationItems}
</UiDock>
```

使用 `const { selected, navigate } = useDockSelection(activeRoute)` 提供挂起反馈。普通点击调用 `navigate(id, () => router.push(path))`，只有最新请求能清除选中项覆盖。给 `UiDock` 传入 `widthMotionKey={locale}` 可在行内标签变化时平滑调整宽度。

## 卡片

```tsx
import { UiCard } from '@neoverse-ui/react';

<UiCard as="article" surface="subtle" id="related-reading">
  Related reading
</UiCard>

<UiCard as="a" href="/docs/chapter" surface="glass-elevated">
  Open chapter
</UiCard>
```

`UiCard` 增加共享卡片几何与 Surface 预设，同时转发原生或路由根属性。内容布局与导航行为仍归消费项目负责。

## 原生按钮

```tsx
import { UiButton } from '@neoverse-ui/react';

<UiButton ref={buttonRef} variant="ghost" size="sm" surface="none" onClick={copy}>
  Copy
</UiButton>
```

`UiButton` 接受原生按钮属性与 React 19 ref，默认 `type="button"`，支持 `primary | secondary | ghost | danger | success | warning | accent`、`sm | md | lg`、`stretch`、`leading` 与 `trailing`。`loading` 设置原生 disabled 与 `aria-busy`，同时保留标签。非加载状态下显式 `aria-busy` 会被保留。仅图标子节点要求消费项目提供无障碍标签。

## 仅图标控件

```tsx
import { Settings } from 'lucide-react';
import { UiIconButton } from '@neoverse-ui/react';

<UiIconButton label="Open settings" variant="ghost" size="sm" onClick={openSettings}>
  <Settings aria-hidden="true" />
</UiIconButton>

<UiIconButton as="a" href="/settings" label="Settings" surface="none">
  <Settings aria-hidden="true" />
</UiIconButton>
```

`UiIconButton` 要求无障碍 `label`，保留原生按钮属性与 ref，也支持原生锚点目标。`disabled` 或 `loading` 会禁用原生按钮；禁用链接会失去目标、离开 Tab 顺序并取消激活。其紧凑几何来自共享组件样式表。

## 状态提示

```tsx
import { UiNotice } from '@neoverse-ui/react';

<UiNotice as="aside" variant="warning" action={<a href="/guide">Read the guide</a>}>
  Check this requirement before continuing.
</UiNotice>
```

`UiNotice` 与 Vue 适配器对应，提供 `neutral | info | success | warning | danger` 变体、`div | aside | section` 根、转发的原生属性以及可选操作区域。它提供状态表面；内容语义、图标、标题与操作行为仍归消费项目负责。

## Presence

离场分支在过渡期间不可交互。通过 `UiPresence` 的 `failsafeMs` 或 `useUiPresence(open, { failsafeMs })` 限制退出等待时间。`contentReveal` 只对带 `data-neoverse-content-reveal` 的前景做淡入淡出。`UiEmptyState` 已标记内容，卡片内的前景由使用方标记。

```tsx
import { UiPresence } from '@neoverse-ui/react';

<UiPresence show={open} variant="pop" origin="top">
  Panel content
</UiPresence>
```

`UiPresence` 在共享出场动画期间保留子节点，并在动画结束时卸载，同时带基于变量的超时兜底。`useUiPresence(open)` 为消费项目自有标记暴露 `mounted`、`leaving` 与 `ref`；直接使用 hook 时绑定 Motion 的 `nv-appear` / `nv-vanish` 类与预设属性。Presence hook 与交互式消费项目属于客户端边界。预设与减少动效行为由 `@neoverse-ui/motion` 负责。

## 导航与分段选择

`UiControlSurface` 将任意控件分组，并可带 `trailing` 内容。`UiNavigationItem` 提供无障碍 `label`、`icon`、`active`、`compact`、`indicatorPlacement` 以及禁用链接/按钮语义。它像 `UiAction` 一样支持与路由元素配合的 `asChild`。

`UiSegmentedControl` 使用 `options`，包含 `value`、`label`、可选 `disabled` 与 `ariaLabel`。绑定 `value/onValueChange`，或使用 `defaultValue` 作为内部状态。ArrowLeft/ArrowRight 在启用选项间循环；Home/End 选择端点。禁用状态阻止变化。受控父级可以拒绝更新而不改变选中值。`shape` 是一套完整几何契约：`pill` 时外框、选项与滑块都保持胶囊；`rounded` 时外框保持圆角矩形，并由同一外半径与内缩推导内部选项和滑块。禁止圆角矩形外框搭配胶囊选项/滑块、胶囊外框搭配圆角矩形选项，或只覆写其中一层圆角。承载分段控件的外部托盘同样采用该形状。

设为 `variant="icon-label"` 后，空间充足时并排显示图标和文字。通过指针、键盘或拖动选择选项时，`onOptionSelect` 收到选中的值和对应按钮。可用这个按钮作为主题揭示的起点，`onValueChange` 仍只接收选中值。

## 反馈与展示

- `UiBadge`：`variant`（neutral/info/success/warning/danger）、`size`（sm/md/lg）与标签子节点。
- `UiStatusIndicator`：`status`、`size`（sm/md）、`pulse`、`loading` 与标签子节点。
- 使用 `useAnchoredTooltip()` 时，将 `triggerProps` 传给触发器，在 `activeTrigger` 有值时显示接收 `tooltipProps` 的 `UiTooltipSurface`。详见[提示表面](../../docs/zh-CN/architecture/overlay-contract.md#提示表面)。
- `UiSkeleton`：`variant`（text/title/avatar/circle/rect）、`effect`（shimmer/pulse/none）、`width`、`height`、矩形 `radius` 与可选 `lines`（按所在排版 `1lh` 行盒高度生成单行或多行占位）。数值尺寸使用 CSS 像素。
- `UiStatCard`：`label`、`value`、可选 `unit`、`trend`、`footnote` 与 `surface`；label/value/trend/footnote 接受 ReactNode 内容。
- `UiDistribution`：传入 `label` 和 `items`，每项有唯一 `id`、`label`、非负 `value` 与可选 `tone`。默认环图显示合计，所有值为零时显示空环。分类可重叠时，用 `variant="bars"` 以最大值为基准比较，不求和。
- `UiProfileCard`：传入 `name` 和可选的 `src`、`subtitle`、`description`、`tone`。用 `status` 与 `actions` 属性分别放置状态和操作。`layout` 可选 `row`（默认）、`column` 或 `responsive`；后者在 `nv-layout` 容器达到 `lg` 时改为竖排。给头像外层加 `ui-profile-avatar` 和对应的 `data-tone` 可单独预览同款头像。
- `UiDetailList`：`children`内每个 `div` 放一组 `dt` 和 `dd`。行布局可用 `align="center"` 对齐控件，也可用 `variant="grid"` 自动分列。`inset` 添加内嵌底色。将 `ui-section-title` 用于带前置 SVG 的原生标题，按需追加 `ui-section-title--success` 或 `ui-section-title--neutral`。
- `UiTimeline`：`items`、`ariaLabel` 与可选 `renderItem({ item, index })`。
- `UiStepFlow`：`items` 带 pending/current/complete 状态、`ariaLabel`、`renderItem` 与 `renderStatus`。

## 终端与滚动条

省略 `target` 或传入 `undefined` 时，`UiScrollbar` 装饰文档滚动。仅当文档滚动条在客户端挂载且始终隐藏原生滚动条时，才在服务端页头内联 `scrollbarCriticalCss`。导航与内容增高会自动刷新滚动条，无需路由键。

文档和局部容器的 `orientation` 均支持 `"vertical"`（默认）、`"horizontal"` 和 `"both"`。请在对应方向上启用原生滚动，例如将 `orientation="both"` 与 `overflow: auto` 配合使用。

局部纵向滚动条：用 `const [viewport, setViewport] = useState<HTMLElement | null>(null)` 保存滚动元素。将 `ref={setViewport}` 绑定到可聚焦、有无障碍名称的 `overflow-y: auto` 元素，并在同级放置 `<UiScrollbar target={viewport} />`。两者应是与滚动元素等大的 `position: relative` 容器中仅有的两个子元素。`null` 表示元素尚未挂载，此时滚动条不会启用，也不会接管文档滚动条。局部滚动条会跟踪尺寸和子元素变化，不受文档滚动锁定影响。设置 `nativeOnly` 可仅使用原生滚动条。

[终端组合](../../docs/zh-CN/architecture/terminal-composition.md)包含 React 示例。`UiTerminalSurface` 接受 `titlebar`（`default | auto | macos | windows | linux`）、`maximized`、`onWindowAction`、`status` 与 `actions` 内容。`UiTerminalTranscript` 仅在读者位于尾部时跟随输出，并保留嵌套的无障碍日志。`UiTerminalLine` 渲染转义文本或子节点。

`UiTerminalPrompt` 使用 `value/defaultValue/onValueChange`，保留原生 `onChange`、键盘/组合事件与输入 ref。`suggestion` 仅在光标位于末尾且聚焦时显示匹配的残影后缀。`TerminalPromptSegment` 的 `icon`（`auto` 或系统优先、Shell 与运行时预设）与 `iconOnly` 会自动渲染内置 SVG 图标，同时 `context` 与 `renderSegment(segment)` 仍可定制上下文内容。实时提示行与历史回显支持相同的 `preset`，外部图标库接入方式见终端组合文档。命令执行与接受建议归应用负责。

`UiTerminalEcho` 显示转义后的记录 `text`，其 `segments`、`symbol`、`error` 状态与内置或 `renderSegment` 外观和实时提示一致，但没有输入或 Tab 停靠点。提交历史时捕获 segment 值，避免后续目录变化改写旧提示。

`UiScrollbar` 支持 `autoHideMs`（1200）、`minThumbRatio`（0.1）、`refreshKey` 与 `hideNative`（true）。设置 `autoHideMs={0}` 可在内容溢出时保持显示。它支持轨道跳转与指针拖拽，保留原生键盘滚动，并在卸载时恢复原生滚动条所有权。文档滚动条在服务端渲染时带 `data-hide-native`，因此服务端渲染的轨道会在首次绘制时移除原生滚动条，而不是等到水合后；`hideNative={false}` 保留原生滚动条。