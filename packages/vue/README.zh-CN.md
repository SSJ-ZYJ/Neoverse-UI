# @neoverse-ui/vue

[English](README.md)

<!-- Source: packages/vue/README.md -->
<!-- Source-SHA256: e35010a422a9341979b8890130a9fec89202cb0dad4c98b2020ccddaa8f774cd -->

## 在 Vue 项目中安装

需要 Vue `>=3.5 <4`。表单字段和选择控件使用 Vue 3.5 引入的 [`useId`](https://blog.vuejs.org/posts/vue-3-5#useid)，确保服务端渲染和客户端水合时使用相同的 ID。

```sh
bun add @neoverse-ui/vue
```

在 `src/main.ts` 中引入一次编译好的样式：

```ts
import '@neoverse-ui/vue/index.css';
```

在 `.vue` 文件中按名称导入用到的组件，无需全局注册：

```vue
<script setup lang="ts">
import { UiCard } from '@neoverse-ui/vue';
</script>

<template>
  <UiCard>项目设置</UiCard>
</template>
```

样式表包含共享样式变量、动效、材质和组件所需的工具类。如果项目自行编译 [Tailwind CSS 4 主题](../tailwind/README.zh-CN.md#tailwind-css-4)，请省略 `index.css`。

[交互式表单示例](../../README.zh-CN.md#vue) · [主题与材质](../../README.zh-CN.md#主题与材质) · [极光玻璃层级的本地化名称](../tokens/README.zh-CN.md#极光玻璃)

### Nuxt

使用 Nuxt 4.7 和 Vite 8.4 时，在 `nuxt.config.ts` 中加载样式，不再从 `main.ts` 引入：

```ts
import { neoverseUi } from '@neoverse-ui/vue/vite';

export default defineNuxtConfig({
  css: ['@neoverse-ui/vue/index.css'],
  vite: { plugins: [neoverseUi()] },
});
```

插件会迁移已弃用的 `css.devSourcemap` 设置。显式指定的 `dev.sourcemap` 优先。Node 可直接加载 ESM 包，无需为组件库单独转译、排除预构建或禁用 Autoprefixer。

## Dock

在 `UiDock` 中放入 `UiNavigationItem`，由项目提供路由状态、图标和可选的 `trailing` 控件。`shape` 同时控制外框、导航项和移动选中底板的形状，可选 `rounded`（默认）或 `pill`。纵向导航使用 `UiSidebar`。

`UiNavigationItem` 的 `suffix` 插槽让辅助文字与标签共用基线，`decoration` 插槽在选中指示条旁显示额外内容。

底部导航可在 `UiDock` 上设置 `layout="stacked"`，通过 `UiNavigationItem` 的 `icon` 插槽传入图标。各项等宽，图标在上、文字在下。可设置导航栏宽度来填满容器，也可让它随入口数量增宽。默认的 `inline` 布局保留图标与文字左右排列的方式。

调用 `const { selected, navigate } = useDockSelection(activeRoute)`，传入响应式引用或取值函数。将 `selected` 绑定到选中项，普通点击调用 `navigate(id, () => router.push(path))`。只有最新请求能清除挂起反馈。为 `UiDock` 绑定 `:width-motion-key="locale"` 可在行内标签变化时平滑调整宽度。

## 文档与容器滚动

省略 `target` 或传入 `undefined` 时，`UiScrollbar` 装饰文档滚动。仅当文档滚动条在客户端挂载且始终隐藏原生滚动条时，才在服务端页头内联 `scrollbarCriticalCss`。导航与内容增高会自动刷新滚动条，无需路由键。

文档和局部容器的 `orientation` 均支持 `"vertical"`（默认）、`"horizontal"` 和 `"both"`。请在对应方向上启用原生滚动，例如将 `orientation="both"` 与 `overflow: auto` 配合使用。

局部纵向滚动条：用 `const viewport = ref<HTMLElement | null>(null)` 保存滚动元素。将 `ref="viewport"` 绑定到可聚焦、有无障碍名称的 `overflow-y: auto` 元素，并在同级放置 `<UiScrollbar :target="viewport" />`。两者应是与滚动元素等大的 `position: relative` 容器中仅有的两个子元素。`null` 表示元素尚未挂载，此时滚动条不会启用，也不会接管文档滚动条。局部滚动条会跟踪尺寸和子元素变化，不受文档滚动锁定影响。设置 `nativeOnly` 可仅使用原生滚动条。

## 公开组件

[组件清单](../../docs/architecture/README.md#vue-components)中的组件均可从 `@neoverse-ui/vue` 导入。可按[使用场景](../../README.zh-CN.md#组件)选择组件。

`UiTimePicker` 通过 `v-model` 绑定 24 小时制时间字符串。详见[时间输入](../../docs/zh-CN/architecture/form-control-contract.md#时间输入)。

`UiSearchBox` 使用 `v-model` 绑定查询词，通过 `#filters` 插槽接收筛选控件。详见[搜索组合](../../docs/zh-CN/architecture/form-control-contract.md#搜索组合)。

Vue 与 React 共享 CSS 优先的布局原语 `UiGrid`、`UiGridItem`、`UiStack`、`UiContainer`、`UiSplitPane` 与 `UiAppShell`，以及声明式动效封装 `UiReveal`、`UiStagger` 与 `UiCollapse`。两端同时导出 `useScopedLayoutReflow`、`useSharedElementTransition`（含 `sharedElementAttrs`）与 `useLayoutWidthMotion`；详见[架构](../../docs/architecture/README.md#responsive-layout-primitives)与 [Motion](../motion/README.zh-CN.md)。

使用 `useAnchoredTooltip()` 时，将 `triggerProps` 绑定到触发器，在 `activeTrigger` 有值时显示绑定了 `tooltipProps` 的 `UiTooltipSurface`。定位和无障碍关联见[提示表面](../../docs/zh-CN/architecture/overlay-contract.md#提示表面)。

`UiBadge` 的 `sm` / `md` / `lg` 尺寸共享 `--neoverse-badge-font-family` 与 `--neoverse-badge-font-weight`。字号遵循共享标签尺度（16px 根字号下为 13 / 14 / 16px）；各尺寸的行高与内边距保留既有几何。

终端组合（极光玻璃窗口、多套标题栏预设、命令行系统与应用图标识别、输出行、滚动历史与原生终端输入）记录在[终端组合](../../docs/zh-CN/architecture/terminal-composition.md)。`UiTerminalSurface` 支持 `titlebar`（`default`、`auto`、`macos`、`windows`、`linux`）、`maximized` 与 `@window-action`，`TerminalPromptSegment` 支持内置系统优先、Shell 与运行时 `icon` 识别（`auto` 或显式图标名）与 `iconOnly`。实时提示行与历史回显支持相同的 `preset`，外部图标库接入方式见终端组合文档。内嵌 transcript 已配备 `UiScrollbar` 浮层滚动条。服务端渲染的文档级 `UiScrollbar` 会发布 `data-hide-native`，因此原生滚动条在首次绘制时消失，而不是等到水合后；用 `ClientOnly` 包裹则保留旧的挂载后切换行为。

`UiTerminalEcho` 显示已记录命令的 `text`，沿用实时提示的 `segments`、`symbol`、`error` 状态与内置或 `#segment` 渲染，但没有输入或 Tab 停靠点。提交历史时捕获 segment 值；不要把旧命令绑定到当前目录。

## 分段选择

`UiSegmentedControl` 使用 `options`，包含 `value`、`label`、可选 `disabled` 与 `ariaLabel`。绑定 `v-model`，或使用 `defaultValue` 作为内部状态。ArrowLeft/ArrowRight 在启用选项间循环；Home/End 选择端点。`shape` 是一套完整几何契约：`pill` 时外框、选项与滑块都保持胶囊；`rounded` 时外框保持圆角矩形，并由同一外半径与内缩推导内部选项和滑块。禁止圆角矩形外框搭配胶囊选项/滑块、胶囊外框搭配圆角矩形选项，或只覆写其中一层圆角。承载分段控件的外部托盘同样采用该形状。

设为 `variant="icon-label"` 后，空间充足时并排显示图标和文字。通过指针、键盘或拖动选择选项时，`@option-select` 收到选中的值和对应按钮。可用这个按钮作为主题揭示的起点，`v-model` 仍只接收选中值。

## 指标、里程碑与步骤

```vue
<script setup lang="ts">
import { UiStatCard, UiStepFlow, UiTimeline, type StepFlowItem, type TimelineItem } from '@neoverse-ui/vue';

const milestones: readonly TimelineItem[] = [
  { id: 'design', title: 'Design', description: 'Shared contract', time: 'October 1', dateTime: '2026-10-01' },
  { id: 'release', title: 'Release', description: 'Consumer validation', time: 'October 12', dateTime: '2026-10-12' },
];
const steps: readonly StepFlowItem[] = [
  { id: 'plan', title: 'Plan', status: 'complete', statusLabel: 'Completed' },
  { id: 'build', title: 'Build', description: 'Implement the contract', status: 'current', statusLabel: 'Current' },
  { id: 'verify', title: 'Verify', status: 'pending', statusLabel: 'Pending' },
];
</script>

<template>
  <div class="ui-stat-grid">
    <UiStatCard label="Latency" :value="0" unit="ms" footnote="Includes zero-valued metrics" />
    <UiStatCard label="Coverage" :value="98.6" unit="%" trend="+2.4% this month" />
  </div>
  <UiTimeline :items="milestones" aria-label="Milestones" />
  <UiStepFlow :items="steps" aria-label="Delivery steps" />
</template>
```

- `UiStatCard` 使用 `UiSurface`（默认 `surface="auto"`）与原生定义列表。`value` 是字符串或数字，包含零值。`unit`、`trend` 与 `footnote` 是可选文本；`label`、`value`、`trend` 与 `footnote` 具名插槽可定制内容。趋势含义、格式与本地化归消费项目负责。`.ui-stat-grid` 在可用宽度内适配两到四张卡片，并在狭窄容器中堆叠。
- `UiDistribution`：传入 `label` 和 `items`，每项有唯一 `id`、`label`、非负 `value` 与可选 `tone`。默认环图显示合计，所有值为零时显示空环。分类可重叠时，用 `variant="bars"` 以最大值为基准比较，不求和。
- `UiProfileCard`：传入 `name` 和可选的 `src`、`subtitle`、`description`、`tone`。用 `#status` 与 `#actions` 插槽分别放置状态和操作。`layout` 可选 `row`（默认）、`column` 或 `responsive`；后者在 `nv-layout` 容器达到 `lg` 时改为竖排。给头像外层加 `ui-profile-avatar` 和对应的 `data-tone` 可单独预览同款头像。
- `UiDetailList`：默认插槽内每个 `div` 放一组 `dt` 和 `dd`。行布局可用 `align="center"` 对齐控件，也可用 `variant="grid"` 自动分列。`inset` 添加内嵌底色。将 `ui-section-title` 用于带前置 SVG 的原生标题，按需追加 `ui-section-title--success` 或 `ui-section-title--neutral`。
- `UiTimeline` 是垂直有序列表；条目要求稳定唯一的 `id` 与 `title`，可选 `description`、`time` 与机器可读的 `dateTime`。`#item="{ item, index }"` 插槽替换主体，但不替换列表或装饰轴。不导出水平变体。
- `UiStepFlow` 是静态有序列表，不是步骤控制器。条目要求稳定唯一的 `id` 与 `title`，可选 `description`、`status`（`pending`、`current`、`complete`）与本地化 `statusLabel`。推进由消费项目负责，并且最多把一个条目标记为 current。Current 条目暴露 `aria-current="step"`；状态形状彼此不同，并在提供时用 `statusLabel` 作为无障碍名称。`#item="{ item, index }"` 与 `#status="{ item, index }"` 定制主体与本地化状态。低于 48rem 的容器使用垂直步骤；更宽的容器使用等宽水平布局。
- 字符串 prop 按文本渲染，绝不作为 HTML。三个组件都复用既有主题/排版 Tokens，不引入动效。它们是 Consumer Driven 组件，Vue 与 React 适配器均已提供并有发布级视觉覆盖；详见[组件矩阵](../../docs/architecture/component-contract-matrix.md)。
- Design Lab 深链接：`#data-display-stat-card`、`#data-display-timeline` 与 `#data-display-step-flow`。导入上面的打包样式表以获得组件选择器与 `.ui-stat-grid`。

响应式步骤阈值在构建时从共享 Tailwind 的 `--breakpoint-md` 解析（默认 48rem）；指标最小宽度来自 `--neoverse-layout-container-md`。零配置的 `index.css` 入口已经编译。使用 `components.css` / `theme.css` 源码门面的消费项目必须通过 Tailwind 编译，而不是把门面当作普通浏览器样式表加载。

## 表单与浮层

```vue
<UiField
  v-slot="{ controlAttrs }"
  control-id="email"
  label="Email"
  description="Used for release notifications."
  :message="emailError"
  :validation="emailError ? 'error' : 'none'"
  required
>
  <UiInput v-bind="controlAttrs" v-model="email" type="email" :validation="emailError ? 'error' : 'none'" />
</UiField>

<UiCheckbox v-model="notifications" name="notifications">Release notifications</UiCheckbox>
<UiPopover aria-label="Project details">
  <template #trigger>Details</template>
  <p>Project details</p>
</UiPopover>
<UiDropdownMenu :items="actions" aria-label="Project actions" @select="onAction">
  <template #trigger>Actions</template>
</UiDropdownMenu>
```

`controlAttrs` 包含传入的 `controlId`、通过 `aria-describedby` 关联的已渲染描述/消息 ID，以及启用时的原生 `required`/`disabled` 标记。`descriptionId` 与 `messageId` 覆盖 SSR 稳定默认值。把这些属性绑定到真实控件；普通子节点仍受支持，不会被自动改写。显式合并额外的消费项目描述 ID。Field 不校验值，也不重置受控状态。

选择控件使用 `v-model<boolean>`，RadioGroup 使用 `v-model<string | number>`。原生名称与值仍参与表单提交；重置 `v-model` 的消费项目同时负责同步表单状态。`readonly` 保持控件可聚焦并阻止变化。

`UiInput type="number"` 渲染主题化增减按钮，同时保留原生数字输入、键盘方向键与 `min`/`max`/`step` 约束。`increment-label` 与 `decrement-label` 本地化其无障碍名称（默认：`Increase value` / `Decrease value`）。使用 `step="any"` 时，按钮按 1 改变值并保留小数部分。禁用与只读输入会同时禁用两个按钮。

Popover 是非模态的，不捕获焦点。Popover/DropdownMenu 支持 `v-model:open`、`default-open`、`disabled` 与放置方式；Select 共享同一套定位运行时。关闭与焦点策略见仓库中的表单与浮层规范。

## Presence

```vue
<script setup lang="ts">
import { UiPresence, presence, staggerStyle } from '@neoverse-ui/vue';
</script>

<UiPresence :show="open" variant="pop" origin="top">Panel content</UiPresence>

<Transition name="nv">
  <span v-if="open" v-bind="presence('rise')">Content</span>
</Transition>
```

`UiPresence` 在共享出场动画期间保留子节点，随后卸载，并带基于变量的超时兜底。`presence(variant, origin?)` 把共享预设属性绑定到原生 Vue 过渡；`staggerStyle(index, options?)` 为 `TransitionGroup name="nv"` 子节点设置入场延迟。预设、时序与减少动效行为归 `@neoverse-ui/motion` 负责。

离场分支在过渡期间不可交互。通过 `UiPresence` 的 `failsafeMs` 限制退出等待时间。使用 `contentReveal` 或 `presence('fade', undefined, { contentReveal: true })` 只对带 `data-neoverse-content-reveal` 的前景做淡入淡出。`UiEmptyState` 已标记内容，卡片内的前景由使用方标记。

## 布局宽度动效

```vue
<script setup lang="ts">
import { useLayoutWidthMotion } from '@neoverse-ui/vue';

const header = ref<HTMLElement | null>(null);
useLayoutWidthMotion({
  root: header,
  targets: '.brand, .navigation > [data-surface]',
  trigger: () => [locale.value, theme.value],
});
</script>

<template>
  <div ref="header">
    <div class="brand">…</div>
    <nav class="navigation"><div data-surface>…</div></nav>
  </div>
</template>
```

该组合式函数在更新前采样每个可见目标，随后在共享 `spatial` 角色上为变化的宽度做动画，因此随文案增减的一组盒子——语言切换、主题标签——会沿同一条曲线运动。消费项目提供容器、选择器与触发值；采样、终点解析、中断与清理保留在共享库中。被中断的变化从已到达的帧继续；缩放、减少动效切换或卸载会结束运行，而不是留下过期终点。首次渲染或水合时不播放动画。变宽的盒子在运行期间保持替换文案在一行，使更长标签随盒子展开而显现，而不是在动画中途换行；共享方法在运行结束时恢复消费项目的内联样式。

Design Lab 在两处使用该组合式函数：「切换动效」样例（`foundation-motion-playground`）在语言切换时伸缩标识、导航与偏好盒子，以及它自己的工具栏——主题、语言与返回总览控件在语言切换时一起运动。两者都由实验室语言控件驱动。

完整组件 API 与架构说明见 [Neoverse-UI 仓库](https://github.com/SSJ-ZYJ/Neoverse-UI)。