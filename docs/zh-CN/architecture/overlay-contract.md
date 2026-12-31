# 浮层行为规范

Status: adopted

应用自定义控件复用库的键盘焦点环时，在客户端入口调用一次 `installFocusModality(document)`。页面监听主指针按下，即使已聚焦的控件未再次触发焦点事件，也能识别指针操作。自定义的键盘焦点装饰使用 `:focus-visible:not(:where([data-neoverse-focus-origin='pointer']))`。不要主动移除焦点；键盘导航、对话框焦点恢复和文本输入反馈应保持不变。

仅按 Esc 关闭鼠标或触摸打开的浮层时，焦点仍回到触发控件，但不会额外显示键盘焦点环；使用 Tab 或方向键进行导航时，仍保留可见焦点。

[English](../../architecture/overlay-contract.md)

<!-- Source: docs/architecture/overlay-contract.md -->
<!-- Source-SHA256: 1968717da5d087b73fe4cde8f38509a198cb0853d2061e74426754817af912d0 -->

Neoverse-UI 对锚定的浮层使用同一套浮层行为规则。Popover、DropdownMenu 与锚定的表单面板共用与框架无关的定位运行时，按局部材质作用域选择浮层配方。顶层保留 DOM 作用域；异地挂载通过共享桥接传递调用位置的有效材质，并在退出动画期间保留最后解析的材质。

## 运行时归属

`@neoverse-ui/overlay-runtime` 负责：

- 相对触发器的视口定位，
- `auto`、`bottom-start`、`bottom`、`bottom-end`、`top-start`、`top`、`top-end`、`left-start`、`left-end`、`right-start` 与 `right-end` 放置方式，
- 当下方视口无法容纳 `auto` 放置的面板时自动向上翻转，
- 视口限制，
- CSS 缩放补偿，
- 可选的触发器宽度匹配，
- 面板打开期间的滚动与缩放跟踪，
- 内容异步改变尺寸、触发器移动但没有滚动/缩放事件时的几何跟踪，
- 原生 Popover API 检测，
- Popover 不可用时的固定定位回退行为。

框架适配器不重复实现这些算法。

触发器和面板在面板所属文档中测量。滚动、尺寸变化和动画帧均使用该文档所属的窗口，包括由父窗口调用运行时、在同源 iframe 内打开面板的情况。间距变量接受 CSS 长度，包括计算结果和视口单位；该设置没有百分比参照尺寸。

打开期间，一个动画帧会采样触发器的视口矩形与面板的布局尺寸。只有几何变化才请求写入定位；未变化的帧不会重写坐标。这覆盖布局位移与被变换的祖先，同时保留既有 CSS 缩放与视口限制规则。关闭、禁用、卸载或断开任一元素都会取消该帧并移除跟踪/关闭监听器。不安装全文档变更观察器，也不添加第二套定位算法。这不会为回退规则增加通用的旋转或缩放包含块支持。

## 顶层行为

浏览器能在退场期间保留顶层面板时，Popover 与 DropdownMenu 使用原生顶层堆叠与轻触关闭。否则由运行时处理外部按下和 Esc，面板可在顶层完成退场，不会掉到祖先元素后面。ContextMenu 手动处理关闭，以便把子菜单也视为内部区域。不支持 Popover API 时，文档内的固定定位面板仍遵循相同的定位规则。

Select、Combobox、MultiSelect 与 DatePicker 在所有浏览器中都使用文档浮层。面板挂载到文档 body，高于普通内容但低于更高的浮动界面，并通过 Portal 桥接保留调用位置的材质作用域。共享运行时负责定位、外部关闭与焦点。

SearchBox 也使用文档浮层。筛选组使用固定定位，但在 DOM 中仍位于搜索字段内，因此原生筛选控件保留表单关联和 Tab 顺序。浮层默认在整个搜索字段下方打开，宽度与搜索字段一致且不超出视口，必要时翻转到上方。

文档中的固定面板不是浏览器顶层。层级变量只能在所在的层叠上下文内排序，无法把面板抬到较低祖先上下文的兄弟元素之上。此规则适用于所有文档浮层锚定面板。应避免让浮层祖先落入较低的层叠上下文；组合明确隔离层级时，应避免裁剪浮层宿主，并把宿主放在它要覆盖的兄弟元素之上。对于内联回退面板，宿主可用 `:has(.ui-overlay-panel--fallback-open)` 仅在面板打开时提升所在区块的层级。运行时不调整祖先层叠上下文的顺序。

悬浮卡在所有浏览器中刻意使用文档浮层：它传送到 body，且不调用 `showPopover`，因此更高层的浮动工具栏、媒体播放器、Toast 与模态表面仍绘制在它之上。卡片仍高于普通页面内容，并通过 Portal 脱离触发器被裁剪或变换的祖先。因此，从原生模态或 Popover 内部触发的悬浮卡需要该表面自身的层级；默认文档浮层位于其下。

### 层级诊断

浮层盖住浮动工具栏而不是位于其下时，这是层级选择错误，不是填充或阴影问题。

1. 读取 `panel.getAttribute('popover')` 与 `panel.matches(':popover-open')`。顶层面板高于页面所有 `z-index`，调高或调低 `--neoverse-overlay-layer` 都不会改变结果。对需要位于浮动界面之下的表面移除顶层路径，或把卡片组合到该表面自身的层级。
2. 把 `getComputedStyle(panel).zIndex` 与竞争控件的计算 `z-index`、`--neoverse-layout-layer-*` 令牌对照。
3. 在重叠处调用 `document.elementsFromPoint(x, y)`，第一个条目就是最上层绘制。`pointer-events: none` 元素不会出现在列表里，装饰画布需另行确认。
4. 如果面板应在上方却不在，检查 Portal 宿主与每一级祖先层叠上下文；较低上下文内的 `z-index` 无法逃逸。
5. 调整层级后，确认材质类仍在（`material-role-overlay`），玻璃滤镜与边缘完整。不要用不透明覆盖或移除材质来修复层级。

通用极光玻璃材质辅助类不得用 `position: relative` 替换运行时定位。因此浮层面板与表单弹出层直接拥有自己的定位上下文。

原生与回退浮层都在面板本地绘制玻璃细边。圆角透明度遮罩将材质的背景提亮限制在轮廓上，左上与右下的覆盖率更高。面板本体仍使用独立的模糊；共享 WebGL 画布不重复绘制这些边缘。

## 关闭与焦点

- Escape 关闭已打开的浮层。组合输入期间，`UiDialog` 将 Escape 交给输入法处理，不移动焦点，也不请求关闭。组合输入结束后，除非将 `closeOnEscape` 设为 `false`，否则按 Escape 会请求关闭对话框。
- 当用户在 `auto` Popover 外部激活时，原生轻触关闭会关闭它。
- Escape 与显式选择条目都会把焦点恢复到触发器。
- 禁用触发器不能打开面板。
- 受控与非受控框架状态必须表现一致；在 Vue 中，省略布尔 `open` prop 时必须保持 `undefined`，避免意外变成受控的 `false`。

关闭请求是改变受控 `open` 的请求。父级更新后，适配器让实际面板与最终生效的 prop 保持一致。如果父级保持 `open=true`，面板保持打开，而不是留下已展开触发器与隐藏面板。原生 toggle 事件按同一策略处理。跟踪与关闭清理会捕获已挂载面板，因此卸载不依赖已被清空的 ref。

带动效的原生模态对话框在关闭完成时恢复焦点。如果在退场期间按 Tab 或 Shift+Tab，对话框会立即关闭，同一次按键会按浏览器的正常焦点顺序从触发器继续导航。

### 等待浮层离场

页面截取前，用 `@neoverse-ui/overlay-runtime` 的 `getOverlayPhase(document)` 区分锚定浮层的打开（`open`）、离场（`exiting`）和关闭（`closed`）状态。逻辑上关闭的菜单仍可能可见。在选择回调里调用 `await waitForOverlayExit(document, { signal })`，让适配器先处理关闭，再等最后一个浮层（包括子菜单）完成离场。绘制结束返回 `closed`，保持打开或重新打开返回 `open`，可选的信号取消等待时返回 `aborted`。调用方决定是否截取，运行时不会强制关闭常驻浮层。

## 列表选项反馈

Combobox（含搜索建议）、MultiSelect 和 Select 使用高亮底色与勾号标记已选项。Combobox 和 MultiSelect 使用另一层淡色来标记键盘导航的当前项，Command 命令面板也会高亮当前项。强制颜色模式下，虚拟焦点使用系统颜色的轮廓。选项反馈不改变浮层的材质、模糊或边缘。

## 共享元素动画

Popover 与 DropdownMenu 从触发器的视口矩形展开，关闭时收回触发器。ContextMenu 以唤出位置为起点，子菜单以父菜单行为起点。切换菜单行会从新行播放展开动画，再次激活同一行不会重播。

Select、Combobox、MultiSelect、DatePicker 与 SearchBox 在文档浮层中使用同一种锚定动画。面板从锚点展开，关闭时收回锚点；SearchBox 的锚点是整个搜索字段，而非筛选按钮。启用减少动态效果偏好时跳过移动动画，定位、层级与关闭行为不变。

Dialog 默认以打开前聚焦的元素为起点。Vue 和 React 都可通过 `motionSource` 指定另一元素，例如指针事件的 `event.currentTarget`；传 `null` 则保留默认出入场动画。此属性不改变焦点归还目标。打开时选定来源，关闭时重新测量；如果触发器移动，面板会收回其当前位置。来源隐藏、离开文档或不存在时，回退到默认出入场动画。

面板在展开与收回时始终保持最终布局和字号。带圆角的可见区域从触发器靠近面板的一侧展开，再收回原处。宽输入框不会拉宽较窄的日历；右键菜单从指针位置展开，文字不会缩成一点。HoverCard 也遵循这一规则。中途反向时从当前画面继续，展开完成后解除裁切，保留完整阴影。无需克隆 DOM 或捕获背景。启用减少动态效果偏好时跳过位移和展开动画。

Dialog 在遮罩上使用专用的半透明底色 `--neoverse-dialog-background`，而不是覆盖率较低的普通浮层底色。`--neoverse-dialog-scrim` 独立控制周围页面的压暗程度。面板保留抬升层级玻璃的模糊与边缘效果。

正文滚动区域延伸到面板内边距，为阴影和焦点环留出空间。标题和操作区不随正文滚动。强制颜色模式关闭滚动边缘的渐隐。

为 `UiDialog` 传入本地化的 `closeLabel`，可在标题旁显示关闭按钮，按下时发出与 Escape 相同的受控关闭请求。长标题在按钮旁换行，底部操作栏仍可省略。不传 `closeLabel` 时不增加按钮。

Vue 的 `portalClass` 和 React 的 `portalClassName` 把类名加到单个对话框面板与遮罩的共同父元素。例如，在 `@media (prefers-reduced-motion: no-preference)` 中为这个类设置 `--neoverse-motion-enter-duration`、`--neoverse-motion-enter-easing`、`--neoverse-motion-exit-duration` 和 `--neoverse-motion-exit-easing`。仅面板使用的位移仍写在 `class` 或 `className` 指定的类中。
将 `motionSource` 设为 `null` 即可使用面板的进出过渡，不从触发器起动。

模态遮罩只压暗页面，不改变页面的背景滤镜。对话框、抽屉、命令面板和图片预览从打开到退出，后方的极光玻璃表面始终保留背景采样。图片收回到悬浮顶栏下方时，顶栏仍保持模糊。

对话框即使原地淡入，也要遮住下方控件的玻璃边缘。对话框内的控件保留局部光学边缘。关闭后，页面上不再受遮挡的边缘恢复显示。

删除等破坏性操作的确认按钮使用 `UiButton variant="danger"`。普通确认保留 `primary`；对话框的 `alertdialog` 角色不会自动改变按钮颜色。

## 提示条

每次公告都更新 `resetKey`，即使 `message` 不变，已打开的 Toast 也会重新计时，无需重新挂载。悬停和聚焦仍暂停计时，`duration` 设为零时保持打开。

只有一个操作时设为 `presentation="action-only"`，用 `message` 提供按钮文字。Vue 监听 `@action`，React 传入 `onAction`，由调用方决定何时关闭。此模式没有状态图标和关闭按钮，默认不自动关闭。

## 图片预览

用指针从缩略图按钮打开预览时，即使浏览器点击时未聚焦按钮，关闭预览也会把焦点还给该按钮。键盘打开时保留原有的焦点归还目标。

图片往返时均等比缩放。缩略图和预览图的宽高比不同时，按缩略图边界裁切，不拉伸图片。

可同时设置 `origin`、`src` 和 `open`。对话框立即接管焦点，缩略图交接等当前图片尺寸可用后再开始。关闭、切图或卸载会取消待执行的测量。原生对话框在收回结束前持续遮挡背景玻璃边缘，无需调用方添加遮挡标记。

图片在整个视口内居中。工具栏和说明文字悬浮在图片上方，放大后的图片可以延伸到视口底边。在工具栏两侧拖动可平移图片，滚动滚轮可缩放图片。

从预览打开到原生对话框关闭，背景页面保持原有滚动位置，图片收回到缩略图的过程中也不会滚动。

`UiImagePreview` 使用原生模态对话框。传入已渲染的缩略图元素作为 `origin`，可让预览图在缩略图与浮层之间双向移动，交接时保留缩略图的裁切。遮罩和玻璃工具栏与移动中的图片分别过渡。工具栏的底色、文字和交互反馈跟随当前主题，不叠加第二层遮罩。点击图外空白可关闭预览，点击或拖拽图片不会关闭。没有可见缩略图时，保留居中的淡入淡出与轻微缩放。工具栏、键盘、滚轮与双击触发的缩放带缓动，拖拽与双指捏合则直接跟手。启用的工具栏按钮有按压反馈，点击区域大小保持不变。启用减少动态效果偏好时，取消过渡与按压缩放，保留按压底色。

## 命令面板

`UiCommand` 打开时聚焦搜索框。面板向下短距离滑入并淡显，关闭时沿原路返回，遮罩独立淡入淡出。选择命令、按 Escape、激活关闭按钮或遮罩都会请求关闭。按下可用的命令项或关闭按钮时，底色变化，文字、图标和点击区域保持原尺寸。启用减少动态效果偏好时，取消过渡，保留按压底色。

筛选时只在已打开的面板内切换结果。输入和键盘导航立即使用最新结果，即使没有匹配项也不等待动画结束。启用减少动态效果时跳过结果过渡。

默认搜索对命令的标签、说明、分组和关键词执行不区分大小写的子串匹配。`filterItem(item, query)` 可替换匹配规则。回调收到去掉首尾空白、保留大小写的非空查询；空查询显示全部命令。

## 提示表面

将 `useAnchoredTooltip()` 与 `UiTooltipSurface` 配合使用，展示不含交互控件的提示。把 `triggerProps` 绑定到一个或多个可聚焦元素，把 `tooltipProps` 绑定到同一文档内的一个提示表面。hook 设置 `role="tooltip"`，并将提示与当前触发器关联，保留 `aria-describedby` 中已有的 ID。每个触发器仍需有自己的无障碍名称。浮层内需要链接或其他交互内容时，请使用 `UiHoverCard`。

```vue
<script setup lang="ts">
import { UiTooltipSurface, useAnchoredTooltip } from '@neoverse-ui/vue';

const { activeTrigger, triggerProps, tooltipProps } = useAnchoredTooltip();
</script>

<template>
  <button v-bind="triggerProps" type="button" data-hint="请先选择文件" aria-disabled="true">
    导出
  </button>
  <UiTooltipSurface v-bind="tooltipProps">{{ activeTrigger?.dataset.hint }}</UiTooltipSurface>
</template>
```

```tsx
import { UiTooltipSurface, useAnchoredTooltip } from '@neoverse-ui/react';

function ExportAction() {
  const { triggerProps, tooltipProps } = useAnchoredTooltip();
  return (
    <>
      <button {...triggerProps} type="button" aria-disabled="true">导出</button>
      <UiTooltipSurface {...tooltipProps}>请先选择文件</UiTooltipSurface>
    </>
  );
}
```

`activeTrigger` 是当前触发元素或 `null`，在 Vue 中是浅层引用。指针移入或触发器聚焦时显示提示。指针移出时，如果触发器仍有焦点，提示保持可见。失焦、按 Escape 或调用 `dismiss()` 都会隐藏提示，不主动移动焦点。仅触摸移入不会显示提示。可以使用 `aria-disabled` 控件解释操作不可用的原因，原生禁用的按钮无法获得键盘焦点。

提示随滚动、布局和尺寸变化重新定位，在视口和裁剪祖先的边界内换行，优先显示在触发器上方，空间不足时改在下方。若滚动容器太矮，上下均放不下提示，则允许提示在垂直方向超出容器。触发器滚出可视范围，或视口上下均无足够空间时，提示关闭。支持原生弹出层的浏览器通过手动弹出层避开裁剪。若固定定位的回退路径受到祖先变换或裁剪影响，可将表面异地挂载至文档主体（Vue 使用 `Teleport`，React 使用 `createPortal`）。

`data-neoverse-overlay-side` 的值为 `top` 或 `bottom`。hook 提供 `--neoverse-tooltip-anchor-x`，表示触发器中心距提示表面左边缘的距离，单位为表面所在坐标系的 CSS 像素。`--ui-tooltip-arrow-left` 控制箭头中心。靠近边缘时，提示框会收窄箭头底边并减小圆角，保持箭头尖端对准小尺寸触发器。消费项目无需自行测量。单独使用 `UiTooltipSurface` 时，内容立即显示，箭头默认在底部居中，调用方管理定位、显示状态和无障碍关联。

如需入场动效，将[共享 Motion 的 `fade` 预设](../../../packages/motion/README.zh-CN.md#presence-引擎)应用到包裹文字的子元素，例如设置 `class="nv-appear"`（React 使用 `className`）和 `data-neoverse-motion="fade"`。不要在提示表面的根节点上应用不透明度或滤镜动画，以便背景滤镜从第一帧起采样真实背景。

## Drawer

`UiDrawer` 使用 `open` 控制边缘面板，默认关闭。Vue 绑定 `v-model:open`，React 绑定 `open` 与 `onOpenChange`。通过 `aria-label` 或 `aria-labelledby` 提供无障碍名称，内容放在默认插槽或 `children` 中。`side` 支持 `left`（默认）与 `right`。

`modal` 默认为 `true`。模态抽屉挂载于文档根部，与 Dialog 共用 `--neoverse-layout-layer-modal` 层级。它位于普通页面浮层之上，但不会盖住层级更高的控件，例如浏览器扩展工具栏。最上方的文档模态面板约束 Tab，关闭时把焦点归还给先前聚焦的元素。Escape 和激活遮罩会请求关闭；`closeOnOutside` 设为 `false` 可禁用遮罩关闭。调用方更新 `open` 前，抽屉保持打开。

将 `modal` 设为 `false` 可作为宽屏常驻导航等行内面板使用。行内面板参与布局，打开时不捕获或移动焦点。模态位置使用 `--neoverse-drawer-width` 与 `--neoverse-drawer-inset` 变量，可用 `width` 传入 CSS 长度来覆盖默认宽度。抽屉遵循减少动态效果与降低透明度偏好。

## Popover

`UiPopover` 暴露按钮触发器与 `role="dialog"` 面板。调用方为对话框内容提供无障碍标签。Popover 不强制菜单语义，也不捕获焦点。

触发器是共享按钮。`triggerVariant` 选择其变体，默认 `secondary`，因此现有消费项目保留相同触发器类。`ghost` 复用共享 ghost 按钮类：透明外观配标准 hover 与按压底色，适用于位于页面头部等 ghost 外观内的触发器。`UiDropdownMenu` 暴露相同选项与默认值。

触发器的 `aria-controls` 引用面板生成的 ID，关闭时也保持关联。Vue 与 React 使用各自的 SSR 稳定 `useId`；多个实例获得不同 ID，水合/打开/关闭循环保持关联。ID 是内部实现细节，消费项目不得依赖其格式。

## DropdownMenu

`UiDropdownMenu` 暴露：

- 触发器上的 `aria-haspopup="menu"`，
- 引用 SSR 稳定面板 ID 的 `aria-controls`，生命周期规则与 Popover 相同，
- 面板上的 `role="menu"`，
- 带 `role="menuitem"` 的原生按钮菜单项，
- ArrowUp / ArrowDown 循环，
- Home / End 导航，
- 跳过禁用项，
- 打开时聚焦第一个启用项（指针打开时抑制视觉焦点环，直至开始键盘导航），
- 按一次 Tab 即可退出菜单（菜单项与列表项使用 `tabindex="-1"`），
- 选择后关闭并恢复触发器焦点。

## Select 复用

`UiSelect` 保留既有 combobox/listbox 行为，但面板定位与跟踪委托给同一个浮层运行时，并使用文档浮层层级。Select 不得重新引入独立的 fixed/absolute 定位实现。

## 验证

规范在三个层级覆盖：

1. 放置、翻转、限制与超大面板的运行时单测；
2. Vue/React 组件接口测试，覆盖角色、属性与禁用状态；
3. Playwright 浏览器测试，覆盖真实 Popover 行为、Escape、轻触关闭、焦点恢复、键盘导航、视口包含，以及更高浮动界面覆盖表单面板的重叠回归。

专门的交互测试还会在挂载 Vue/React 测试组件前禁用 `HTMLElement.prototype.showPopover` / `hidePopover`，强制固定定位回退，而不是依赖浏览器默认支持。额外的受控/只读/重置场景通过 `contract-fixtures=1` 选择启用；它们不改变默认 Design Lab 布局。

`tests/e2e/overlays/overlays.spec.ts` 覆盖触发器位移、异步内容增长、缩放、ID 关联、关闭、焦点返回、视口包含以及禁用/卸载时取消。两套适配器还会在各自的 `overlay-hydration.test` 套件中渲染服务端标记并水合；这些是 DOM 水合检查，不是辅助技术验收。跨浏览器配置也会在既有交互套件之外选择跟踪、审计、表单语义/行为与浮层回归套件。

## 光标锚定菜单

`AnchoredOverlayOptions` 接受 `trigger` 元素或 `point`。点是零尺寸矩形，因此光标菜单复用相同的翻转、视口限制与缩放补偿；`placement: 'auto'` 仍会在指针下方打开，下方视口无法容纳时向上翻转。`trigger` 可选，`focusReturn` 指定点锚定浮层关闭时接收焦点的元素，因为光标打开没有可返回的触发器。`previousFocus` 报告面板打开前持有焦点的元素，由适配器在展示时记录。

已关闭的手动 popover 在 Firefox 中会把键盘焦点留在自身内部：该引擎只按自己的节奏移除焦点，从而把一个菜单行留在已隐藏的表面上。Chromium 与 WebKit 在 `hidePopover()` 期间就把焦点移出。手动浮层正是运行时已经接管关闭的场合，因此也接管配套的焦点释放：`hideAnchoredOverlay` 依次尝试 `focusReturn`、`trigger`、`previousFocus` 归还焦点，没有归属时则让已关闭的行失焦。轻关闭的浮层仍把焦点交给引擎处理。

回退包含块修正读取面板自身的布局盒。尚未布局的面板会报告全零矩形，这会把修正变成重复偏移，因此这种情况下跳过修正。原生 popover 不受影响。

`UiContextMenu` 是这条路径的适配器。它渲染 `role="menu"`，包含 `menuitem`、`menuitemradio` 与 `menuitemcheckbox` 行、分隔线与标题，并复用 DropdownMenu 键盘行为：ArrowUp/ArrowDown 循环、Home/End、跳过禁用项、打开时聚焦第一个启用项、Escape 与选择关闭面板，以及焦点恢复。关闭原因仍为 `escape` 与 `outside`；光标菜单没有触发器，因此只应用文档监听器。

更新 `point` 时，已打开的上下文菜单从当前画面位置平滑移到新位置，不会关闭或重播入场动画。滑动途中再次更新位置会改向新目标。定位规则仍生效；启用减少动态效果时直接移位。若外部位置的右键事件没有被上下文菜单处理器通过 `preventDefault()` 接管，则关闭菜单。

`data-neoverse-overlay-side` 记录面板在锚点哪一侧（`top`、`bottom`、`left` 或 `right`）打开。光标菜单没有可用的共享元素几何数据时，以相反边缘作为出入场起点。所有浮层面板（`UiPopover`、`UiDropdownMenu`、`UiContextMenu`、`.ui-context-menu__submenu`、`UiSelect` 下拉框与 `UiDialog`）统一复用 `.ui-overlay-panel` 的 `body-sm` 字体排版、`material-glass-elevated` 材质与无遮挡方向性极光玻璃边缘高光，并通过 `control-feedback` 统一行内点击项的悬停反馈；模态对话框保留在 `--neoverse-layout-layer-modal`（`show()` + `.ui-dialog__backdrop` 遮罩过渡与范围化 Tab 循环）以使浏览器插件等更高层级浮层保持不被遮挡，同时支持 `size`（`sm`、`md`、`lg`）与 `role`（`dialog`、`alertdialog`）配置。

带 `children` 的行会在点击、悬停或 ArrowRight 时打开子菜单，ArrowLeft 把焦点返回父行。子菜单是面板旁顶层中的第二个 `popover="manual"`，因此父行保持可见，面板保持自身宽度。适配器用 `containedElements` 注册该列，使列内指针按压不会关闭父级。两个表面一起关闭。

通过 `UiContextMenu` 的 `viewportInsets` 为固定栏预留空间。可选的 `top`、`right`、`bottom` 和 `left` 为常规视口间距之外的物理方向留白，单位是 CSS 像素。主菜单与子菜单在剩余矩形内翻转、定位和滚动。

在任一面板内再次右击不会打开浏览器菜单或激活菜单行。同一文档内打开另一个 `UiContextMenu` 时会请求关闭先前的菜单，不向原目标归还焦点。面板外无人接管的右键仍可打开浏览器菜单。

鼠标从展开的父菜单行移入二级菜单时，父行保留与普通悬停相同的一层高亮，不再叠加展开态底色。

二级菜单与父面板略微重叠，而不是仅仅接触。它在接缝处覆盖父面板玻璃边缘，未覆盖的轮廓仍然可见。

`autoFocus` 默认是 true。指针打开传 `false`，使区域保持焦点，编辑器保留选择高亮；方向键随后从第一行或最后一行进入面板。键盘打开则立即把焦点移入面板。

任何新的锚定浮层基础组件都应先复用此运行时，再添加新的定位实现。