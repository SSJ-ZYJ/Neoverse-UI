# @neoverse-ui/motion

[English](README.md)

<!-- Source: packages/motion/README.md -->
<!-- Source-SHA256: 661000ab865be81bdc7c6beb7e401fce2ced360ead9d9dc55032bf5499035d14 -->

Neoverse-UI 的单一动效规范：变量、Presence 引擎与页面切换动画。组件库中的一切动画都解析到这里发布的值——组件从不硬编码时长、缓动或关键帧。

```sh
bun add @neoverse-ui/motion
```

通过以下方式导入共享动效层：

```css
@import '@neoverse-ui/motion/css';
```

`@neoverse-ui/tokens` 作为内部运行时依赖安装。

## 分层

1. **变量尺度**（`@neoverse-ui/tokens`）：时长（`fast` / `standard` / `expressive`）、缓动（`linear` / `standard` / `emphasized` / `accelerate` / `spring`）、位移距离、Presence 几何与粒子消散时序。在 `prefers-reduced-motion` 下，整个尺度折叠为瞬时。
2. **语义角色**：`feedback`、`state`、`spatial`、`enter` 与 `exit`。组件引用角色而不是原始值，因此修改一个变量即可重新调节整个系统。
3. **Presence 引擎**（`.nv-*` 类）：为所有框架提供统一的入场/出场行为，由 `data-neoverse-motion` 预设属性驱动。
4. **布局动效**：`captureLayoutWidths` / `animateLayoutWidths` 让一组盒子在内容尺寸变化时保持同步，`attachLayoutSizeMotion` / `attachLayoutReflow` 追踪已挂载 DOM 变更，`attachScopedLayoutReflow` 只移动显式选择的保留布局项，`captureLayoutHandoff` / `reconcileLayoutHandoff` 在 DOM 替换前后（如首屏骨架屏切换为真实内容）平滑交接具名地标。
5. **页面切换动画**：由 `startViewTransition()` 编排的 9 种标准 View Transition 预设（`fade`、`glide`、`slide`、`push`、`depth`、`veil`、`curtain`、`iris`、`morph`），支持 `nv-page` / `nv-morph-*` 快照与 WAAPI 回退，并保留可选的 WebGL 粒子 `dissolve` 管线。

## 锚点滚动

将 `.nv-scroll-smooth` 加到实际滚动的元素上；如果滚动的是文档视口，则加到 `html` 上。滚动区域嵌套时，为每个需要移动的区域添加该类。浏览器负责锚点滚动动画，保留原生对齐位置、键盘行为和历史记录。启用减少动态效果时，锚点立即跳转。

## 横向滚动与边缘回弹

`attachEdgeSpringScroll(scroller, content, options?)` 返回清理函数。在原生滚动容器与 `content` 之间放置固定的包裹层，设置 `width: max-content; min-width: 100%; overflow: clip`。滚动容器使用 `scroll-behavior: auto; user-select: none`。只有内层内容移动，拉伸不扩大滚动范围。减少动效模式下保留直接拖动，取消滑行和回弹。

可调整 `dragThreshold`（6 px）、`edgeResistance`（0.28）、`edgeMax`（52 px）、`inertiaFriction`（每 16 ms 保留 0.92）和 `springFrequency`（每毫秒 0.012）。通过 `onPress` 停止自动对齐，通过 `onDragStart` 关闭悬停提示。

## Presence 引擎

选择一个预设后，元素的入场与出场沿同一条路径运动——出场就是入场的反向，这正是动效保持连续的原因。

```vue
<script setup>
import { presence } from '@neoverse-ui/vue';
</script>

<Transition name="nv">
  <span v-if="open" v-bind="presence('pop', 'top')">…</span>
</Transition>
```

预设：`fade`、`rise`、`sink`、`pop`、`veil`、`bloom`、`haze`、`sway`、`spring`、`slide-start`、`slide-end`。`pop` 从原点边缘生长——用 `presence('pop', 'top')` 把原点指向触发边缘，使弹出层从触发器向外生长（边缘到边缘）。`veil`、`bloom` 与 `haze` 带模糊通道；`bloom` 还从远缩放生长，`haze` 在 expressive 时长内无位移地落定，`sway` 带轻微倾斜落位，`spring` 用会越过终点一次的曲线做短位移。

- `<TransitionGroup name="nv">` 增加 FLIP 连续性：被重新定位的相邻项会滑行（`nv-move`），而不是瞬移。使用 `@neoverse-ui/vue` 的 `staggerStyle(index)` 错开入场（出场仍立即执行）。
- `.nv-appear`（或 `presenceAppearClassName`）在首次渲染时零 JavaScript 播放预设——适用于加载指示器、勾选标记与提示的挂载入场。
- `.nv-vanish` 驱动两端的 `UiPresence` 与 React 的 `useUiPresence()` 出场。元素保持挂载，直到实际出场动画结束或取消。没有应用出场动画时立即卸载。
- `.nv-presence`：通过 `@starting-style` + `allow-discrete` 为顶层 `[popover]` 表面提供零 JS 入场/出场。入场与出场都可中断：CSS 过渡从当前帧重新定向，同一列表中的入场与出场元素并行动画。

### 回退档位

模糊是纵深线索，不是必需品。在任意祖先元素上设置 `data-neoverse-motion-fallback`（`presenceFallbackAttribute`）即可强制声明的回退：

| 档位 | 结果 |
| --- | --- |
| `no-filter` | 跳过模糊通道；`veil` 与 `haze` 改为近缩放入场，`bloom` 保留远缩放。`@supports not (filter: blur(1px))` 会自动应用同一档位，也可作为低功耗设备的主动选择。 |
| `fade-only` | 复现不具备独立 `translate` / `scale` / `rotate` 属性的引擎：所有预设折叠为透明度变化。 |

`presenceFallbacks` 列出这两个值。设计实验室的 Presence 示例会在每个档位下渲染同一批预设，让结果可见而不是只被描述。

## 布局宽度动效

语言、主题或标签切换会改变一组盒子所需的空间。为这一尺寸变化做动画，可让整组保持在一条曲线上，而不是让每个盒子——或它周围的网格——跳变。

```ts
import { animateLayoutWidths, captureLayoutWidths } from '@neoverse-ui/motion';

const samples = captureLayoutWidths(document.querySelectorAll('[data-resizing]'));
// …替换内容…
animateLayoutWidths(samples);
```

两个阶段缺一不可：自然宽度只有在更新之后才存在。

- 只采样具有客户端矩形的盒子，因此隐藏断点或已脱离文档的节点不会成为动画目标。
- 所有自然终点都在第一个动画开始前解析完成。为一个盒子做动画会改变周围网格，否则会歪曲后续盒子的终点读取。
- 动画写成 `spatial` 角色上的 `width` 关键帧对，并在结束时释放填充，使每个盒子回到自动尺寸。
- 无论伸缩，带 `data-neoverse-size-motion-label` 的紧凑标签都保持单行，随可用宽度裁切和展开文字，不显示省略号，也不单独淡隐。只裁切标签，不裁切控件焦点环或材质。不含标记标签的普通容器在变宽时临时禁止换行并裁切溢出内容，动画完成或取消时恢复。
- 宽度未变化（在 `tolerance` 内，默认 0.5px）的盒子保持不变。运行期间再次调用 `animateLayoutWidths` 会从已到达的帧继续，因为捕获宽度是从动画样式读取的。
- 减少动效、缺少时长变量或没有 Web Animations API 时，解析为无动画并使用自然宽度。
- 终点从渲染布局测量，因此消费项目必须在测量前等待字体加载完成（`document.fonts.ready`）——更新期间的字体切换会在动画开始后改变自然宽度。

`captureLayoutWidths` 与 `animateLayoutWidths` 与框架无关；Vue 适配为 `@neoverse-ui/vue` 的 `useLayoutWidthMotion`。切换语言时使用[语言动效组](#外观与控件尺寸动效)，无需另设宽度监听。

## 局部布局重排

`attachScopedLayoutReflow(owner, options)` 为局部且显式归属的布局变化提供只含位移的动效。调用方在状态更新前立即调用 `capture()`，在 DOM 提交后、绘制前调用 `reconcile()`，卸载时调用 `dispose()`；在此之前不执行测量。

- 只有标记了 `data-neoverse-layout-item`（`scopedLayoutItemAttribute`）的直接子元素会移动；用 `data-neoverse-layout-static`（`scopedLayoutStaticAttribute`）标记的元素或子树保持普通布局。
- 该原语不插值尺寸、不保留已移除节点，也不观察视口变化。响应式尺寸仍使用普通 CSS，路由或骨架屏替换使用布局交接原语。
- Glass 绘制归属者、浮层、缩放或 `zoom` 的归属者以及减少动效用户会被排除，直接应用 CSS 布局。归属者应保持较小，不要把共享浮层或应用外壳包在其中。

Vue 与 React 通过 `useScopedLayoutReflow` 封装同一原语。

## 布局交接动效

当首屏预绘制外壳或骨架屏子树被已挂载的真实内容替换时，持久节点观察器无法跟随旧节点一起跨越替换边界。给对应地标标上 `data-neoverse-layout-handoff="<key>"`（`layoutHandoffAttribute`），并为高度可能变化的容器（例如包含长描述的页面头部）加上 `data-neoverse-layout-handoff-resize`（`layoutHandoffResizeAttribute`）：

```ts
import { captureLayoutHandoff, reconcileLayoutHandoff } from '@neoverse-ui/motion';

const snapshot = captureLayoutHandoff(root);
mountLiveApp(root);
const handle = reconcileLayoutHandoff(root, snapshot);
// handle.cancel() 会立即停止动画并释放填充。
```

- 可变高度地标会先在 `spatial` 角色上过渡 `height`，使下方流式兄弟节点自然随动，不产生双重位移。
- 其余残余位置偏移以叠加 `translate3d` 做 FLIP 滑行，并在结束后释放填充，不在极光玻璃表面外引入透明度层。
- 未发生明显变化的盒子（在 `tolerance` 内，默认 1px）、减少动效或视口缩放时，自动跳过或干净取消。

`attachLayoutHandoff(root, snapshot, options?)` 取消同一根节点上一次托管的交接，并在结束时释放句柄。调用 `cancelLayoutHandoff(root)` 可中断交接。`cssTimeToMilliseconds(value)` 解析以 `ms` 或 `s` 为单位的非负时长，包括 `.68s`，无效输入返回 `NaN`。

## 选中与导航指示器

Motion 拥有选中底板与导航标记的框架无关几何计算：

- `attachSelectionIndicator(track, indicator, selectedSelector, options)` 在选中元素之间移动控件底板。`draggable` 与 `optionSelector` 让 Tabs 等控件跟随横向拖动，并在释放时激活最近启用选项。
- `attachSelectionPlate(track, indicator, selectedSelector, options)` 处理跨布局封装与嵌套滚动容器的底板，将底板裁切到选中行的可见盒子，并接受 `groupSelector`、`layoutOwner` 与 `draggable`，供 Sidebar 与目录使用。
  Sidebar 启用 `revealSelected`，在选中项、折叠状态或布局变化时，仅将当前行滚动到导航区内最近的可见边缘，不转移焦点或滚动祖先容器。将指示器传为 `null` 可在不使用移动底板时保留这一行为。
- `attachControlSurfaceIndicator(track, indicator, { selection, onReady })` 用同一个 transform 移动 ControlSurface 或 Dock 的导航标记与选中底板，并除以 CSS `zoom` 与祖先 `scale`，使几何保持在布局像素中。Dock 启用 `selection` 以支持拖动和宽度跟踪。
- `attachSegmentedControlSlider(track, options)` 移动分段滑块，预览按下的选项，松手时选中最近的可用项。

`selectionReboundEasing(travel, clearance = 1.5, initialSlope = 0)` 返回一条平滑移动并回弹一次的 CSS 缓动曲线。前两个参数分别是到目标的有符号距离和可用边缘余量，单位为像素。拖动中松手时，第三个参数传入 `velocity * duration / travel`，速度和时长使用相同的时间单位。停住或反向后从静止开始移动，快速甩动时限制初速度。`linear()` 曲线的回弹幅度不超过移动距离的 2%、1.2 像素和指定边缘余量三者中的最小值。移动不足 4 像素时不越过目标，不足 1 像素时使用标准缓动。

Dock、SegmentedControl、Tabs 和 Sidebar 的选中底板沿移动方向伸缩。行程越长，前端领先越多，随后后端跟上。拖动时底板中心直接跟随指针，停住时底板恢复原长。伸缩只作用于选中底板，不拉伸控件、文字或 Dock 指示条。
选中底板的滑动时长比空间过渡长 10%。紧凑 Dock 的滑块以首尾链接为边界，中途反向时也不越界。

`attachSelectionPlate` 与 `attachControlSurfaceIndicator` 测量视口矩形并除以累积祖先 CSS `zoom` 与 `scale`；`attachSelectionIndicator` 与 `attachSegmentedControlSlider` 使用布局偏移。可拖动辅助函数接受 `focusOnRelease` 以应用适配器的指针焦点策略，减少动效下保持直接拖动并跳过落定滑行。

## 披露区域动效

`animateDisclosure(element, expanded)` 在 `state` 角色上让一个已挂载的披露区域在零高度与自然高度之间运动。关闭时立即加上 `inert` 与 `aria-hidden`，高度归零后再设置 `hidden`；展开时先移除这些状态再测量。被中断的运行会从当前屏幕高度继续，运行结束时恢复消费项目原有的内联 `height` 与 `overflow`；减少动效或缺少 Web Animations API 时直接应用目标状态。

```ts
import { animateDisclosure } from '@neoverse-ui/motion';

const animation = animateDisclosure(list, expanded);
await animation.finished;
// animation.cancel() 会在当前高度停止。
```

Design Lab 用它播放资源浏览中示例叶子的展开与收缩，并在动效模块的“展开与收起”样例中展示。Vue 与 React 提供声明式组件 `UiCollapse` 封装 `animateDisclosure`。

## 滚动揭示与序列编排

`attachScrollReveal(element, options)` 与 `applyMotionStagger(container, options)` 复用共享的 Presence 预设（`data-neoverse-motion`）与入场时长变量，用于滚动触发入场及列表、卡片的顺序呈现。

```ts
import { applyMotionStagger, attachScrollReveal } from '@neoverse-ui/motion';

const reveal = attachScrollReveal(section, { variant: 'rise', threshold: 0.2, once: true });
const stagger = applyMotionStagger(grid, { variant: 'rise', step: 40, trigger: 'visible' });
// 卸载时释放观察器并还原元素属性。
reveal.dispose();
stagger.dispose();
```

- **SSR 与无 JS 可访问性**：内容在静态 HTML 中保持可见，不输出 `opacity: 0`；仅在客户端挂载且启用动效并具备 `IntersectionObserver` 时进入待揭示状态。
- **焦点与减少动效**：待揭示子树获得键盘焦点（`focusin`）或系统启用 `prefers-reduced-motion: reduce` 时，区域会立即完整呈现。
- **滚动容器**：在自定义滚动容器上标记 `data-neoverse-scroll-root`（`scrollRootAttribute`），或显式传入 `root`。
- **玻璃兼容**：包裹极光玻璃且不希望引入透明度层时可设置 `fade: false`；揭示完成后回到 `data-neoverse-reveal="visible"`，不残留 transform、filter 或透明度层。
- Vue 与 React 同步提供声明式组件 `UiReveal`、`UiStagger`，以及 `useScopedLayoutReflow`、`useSharedElementTransition` 与 `useLayoutWidthMotion`。为保证极光玻璃光学稳定性与帧率预算，本版本不引入持续 JS 滚动视差。

## 外观与控件尺寸动效

`animateAppearanceChange` 不管理应用的主题或语言状态。把真实的 DOM 更新放在回调中，保持控件实例不变：

```ts
import { animateAppearanceChange, attachLayoutSizeMotion } from '@neoverse-ui/motion';

await animateAppearanceChange(
  () => { document.documentElement.dataset.theme = 'dark'; },
  {
    kind: 'theme-reveal',
    origin: themeControl,
    theme: { current: readAppliedPalette, next: 'dark' },
  },
);

// 在控件行上一次性设置标记，也可以直接写在模板中。
toolbar.setAttribute('data-neoverse-locale-group', '');
await animateAppearanceChange(
  () => {
    document.documentElement.lang = 'en';
    return renderLocale('en');
  },
  { kind: 'locale' },
);

// Mark the descendants to animate with `data-neoverse-size-motion`.
const detach = attachLayoutSizeMotion(controlGroup);
// Call detach() when the group unmounts.
```

- `theme-reveal` 从 `origin` 开始羽化扩散。传入触发控件时以控件中心为起点，适用于键盘操作。如果菜单会在切换前关闭，打开菜单时保存 `origin: { x: event.clientX, y: event.clientY }`。坐标以视口中的 CSS 像素为单位，不要叠加滚动偏移，也不必挂载临时元素。坐标来自其他文档时传入对应的 `document`。`theme-fade` 保留原来的淡入淡出；缺少有效起点或无法播放遮罩动效时，也回退到淡入淡出。扩散时长与羽化宽度分别由 `--neoverse-motion-theme-reveal-duration`、`--neoverse-motion-theme-reveal-feather` 控制。
  在 `<html>` 上添加 `data-neoverse-system-theme-motion`，系统配色变化时，CSS 会在媒体查询通知 JavaScript 前开始过渡已注册的颜色。显式设置的 `data-theme` 或正在播放的外观快照优先。不支持 View Transition 时，两种主题预设也使用这些颜色过渡。
- 外观动效只播放旧界面的快照，下方实时界面仍可点击。新的切换请求会打断当前动效，不排队，也不会丢失之前的 DOM 更新。
  默认不传 `hasNamedElements`，让命名区域随旧界面一起进入快照。切换语言时，支持 `view-transition-scope` 的浏览器在根元素的直接子节点隔离快照名称，不必重算所有后代的样式。其他浏览器在抓帧期间禁用后代的快照名称。传入 `true` 可强制禁用名称；仅当更新前后均无命名后代时，才可传入 `false` 跳过隔离。
  每次切换传入 `theme.current` 和 `theme.next`，使用解析后的配色标识。切回被快照覆盖的配色时，动画从当前进度原地反向，不重拍快照。控件可立即显示最新选择；反向收尾时，等快照重新盖住实时页面，再由回调应用目标配色。回调只负责应用配色。
  主题配色由快照统一过渡。回调新触发的颜色和阴影过渡会在实时页面露出前到达终点；已在运行的效果和布局动效不受影响。
  在位置固定的分段式主题开关上标记 `data-neoverse-appearance-chrome`，将选中的按钮作为 `origin` 传入，即可立即开始切换主题。快照不会遮住开关，滑块与揭幕或淡入淡出动效同步播放。反向切换时，滑块立即移动，扩散边缘收回到开关附近时，开关渐变回原配色。不支持 View Transitions 时，该开关一次性应用配色，避免在滑动期间逐帧过渡整页继承色。
- `locale` 按 `state` 角色让旧快照与新界面交叉淡化。在同一渲染批次更新文案和 `document.documentElement.lang`；Vue 回调返回 `nextTick()`，React 在回调内通过 `flushSync` 提交状态。
  旧画面等待异步更新完成后再淡出，语言开关仍可实时操作。将控件选中值立即绑定到请求的语言，将 `UiDock` 的 `widthMotionKey` 绑定到当前已渲染文案的语言。
  在控件行上标记 `data-neoverse-locale-group`（`localeGroupAttribute`），直接子元素就会按 `spatial` 角色同步调整宽度与位置。保留原节点，用 `data-neoverse-layout-static` 排除单个子元素。宽度变化自然带动相邻元素，只有剩余位移才通过局部布局重排补齐，并沿用玻璃与浮层排除规则。不要标记需要换行的段落，也不要为同一行另设宽度监听。
  连续切换从当前显示的位置和宽度接续。返回的 Promise 会等待快照和组内布局动效结束。不支持 View Transition 时仍保留布局动效，启用减少动效时则全部立即完成。
- `attachLayoutSizeMotion` 对同一个元素的实际宽度和高度做动画。默认只观察带 `data-neoverse-size-motion` 的后代，跳过由容器或文本决定尺寸的侧栏导航项和换行导航项。可用 `targets` 替换默认选择范围，用 `exclude` 排除匹配的子树。默认观察内容更新及 `class`、`style`、`hidden`、`data-size`、`data-scale`、`data-density`、`data-compact`、`data-variant`、`data-surface`、`data-empty-state-variant` 和 `data-orientation`，跳过仅影响绘制的内联样式变化、滚动条移动和 Dock 已接管的宽度动效。`attributes` 替换默认属性列表。如果属性选择器会将绘制变化转为布局变化，需显式包含 `style`。卸载时解除观察；初次挂载、视口变化和原生拖拽缩放不播放动画。显式 `zoom` 档位可按 `spatial` 角色过渡。
  设置 `rootAttributesOnly: true` 后，只有根元素的指定属性变化才触发动效。新插入的子树会在下次属性变化前登记尺寸目标，移除目标时会释放其动画。增删内容和流式文字更新不会打断其他目标。例如，异步加载卡片前用 `{ attributes: ['lang'], rootAttributesOnly: true }` 绑定一次，切换语言时一起更新根元素的 `lang` 和卡片文案。
  紧凑标签可标记 `data-neoverse-size-motion-label`，也可用 `singleLineLabels` 指定选择器。控件尺寸或语言变化时，标签保持单行，只暂时裁切尚未容纳的文字。每个标签只由最近的目标元素（`label.closest(targets) === element`）控制，外层卡片或表面高度变化不会锁定未改尺寸的子控件标签；动画结束后按正常字号完整显示，不为其他译文占位。
  描述等允许换行的内容，在可收缩的块级元素或弹性、网格布局项上标记 `data-neoverse-size-motion-label="flow"`。内部直接放一段文字，或用一个子元素包住富文本。文字按目标宽度排版，只裁切暂时放不下的部分。若外层滚动容器已经负责裁切，则在内部盒子（如表格）上标记 `data-neoverse-size-motion-label="content"`。`animateLayoutWidths` 与 `attachLayoutSizeMotion` 都支持这两种模式，仅在宽度变化时生效，结束或取消时释放。
  设置 `singleLineLabels: false` 可跳过标签查找。动画期间暂停尺寸观察，释放动画填充后恢复。折叠动画重复请求当前目标时复用正在运行的动画，直接更新状态时跳过布局测量。

### 避免双语控件换行

带尾部图标的紧凑操作控件用当前译文决定宽度，文字保持单行，图标不收缩，两者之间沿用组件间距。容器极窄时只截断可见文字，无障碍名称仍使用完整的当前译文。不要按最长译文固定标签宽度，否则较短的译文会在图标前留下空白。如果外部布局必须等宽，把预留空间放在文字和图标组合之外。需要播放宽度动画时，使用 `attachLayoutSizeMotion` 或布局宽度原语的临时不换行行为。

「切换动效」（`foundation-motion-playground`）提供主题、语言（含布局宽度动效）与控件尺寸的操作示例；检查器的独立预览链接按当前译文排布。

## 页面切换动画

```ts
import { startViewTransition } from '@neoverse-ui/motion';

await startViewTransition(
  () => {
    route.content = next; // 替换 DOM
  },
  {
    variant: 'push',
    direction: 'forward',
    target: outletElement,
  },
);
```

### 预设效果

9 种标准预设均运行在标准 View Transitions 之上（当 `document.startViewTransition` 不可用时回退为非粘滞的 WAAPI 入场与 FLIP 平滑切换动画），无需开启任何实验性浏览器特性。

遵循“同背景不移动背景、保持网站一体性”的原则，**内容级预设**（`fade`、`glide`、`depth`、`veil`、`morph`）默认将动画限定在 `contentTarget` / `[data-neoverse-page-content]` 内容层，让相同背景或底板始终保持静止；仅当两页背景确实不同并显式传入 `background: 'surface'` 时才带动整面过渡。**整体切换预设**（`slide`、`push`、`curtain`、`iris`）则始终作为整页动效带动带画布底色的完整页面表面过渡：

| 预设 | 分组 | 动效形式 | 适用场景 |
| --- | --- | --- | --- |
| `fade` | 同背景 | 非对称先退后入内容淡隐淡现（旧页先退场再淡入新页） | 彼此独立的横向页面跳转 |
| `glide` | 同背景 | 共享轴先退后入内容轻滑（`--neoverse-motion-page-glide-distance`） | 文档阅读与工作台路由切换 |
| `depth` | 同背景 | 细腻 Z 轴内容景深缩放（`1.02` / `0.985`，先退后入） | 总览网格与详情页面往返 |
| `veil` | 同背景 | 前景内容柔和虚化聚焦（`--neoverse-motion-page-blur`） | 同背景极光玻璃表面与静谧视图 |
| `morph` | 同背景 | 模仿 PPT 的跨页共享元素平滑几何变形与位移（`[data-neoverse-page-morph]`），未匹配文案先退后入 | 幻灯片演示、跨页视觉焦点衔接与版式演进 |
| `slide` | 整体切换 | 端到端并排方向滑动（`100%`）并带画布底色支撑 | 连续步骤流与幻灯片切换 |
| `push` | 整体切换 | 不透明图层在前景滑入覆盖退后并变暗的旧页面（`24%` 视差） | 层级钻入与返回 |
| `curtain` | 整体切换 | 带画布底色支撑的方向窄羽化渐变光幕（`--neoverse-motion-page-feather`） | 叙事揭示与演示视图 |
| `iris` | 整体切换 | 带画布底色支撑的径向羽化光圈展开与收拢，锚定到 `origin`（`Element` 或 `{ x, y }`） | 从卡片或按钮中心展开详情页 |

传入 `variant: 'none'`（或 `particle: false`）可直接应用更新；调用 `stopViewTransition()` 可立即取消当前编排。使用 `supportsViewTransition()` 检测标准 View Transitions 支持状态。

### 共享元素过渡：从作品列表到预览再返回

给每张封面标注稳定的 `data-neoverse-page-morph` 标识，在详情页的封面上复用同一标识。把当前作品的标识传给 `morphKey`，其余封面随网格淡出，不会各自成为独立快照：

```ts
function showWork(key: string, direction: 'forward' | 'backward') {
  return startViewTransition(
    () => renderWork(direction === 'forward' ? key : null),
    { variant: 'morph', morphKey: key, direction, target: galleryOutlet, resizeTarget: null },
  );
}
```

返回时传入同一标识，路由处理浏览器后退时也是如此。更新前后保留同一个内容容器，并在每个视图中只渲染一张带该标识的可见封面。更新回调完成前需提交 DOM 并恢复滚动位置，例如在 Vue 中返回 `nextTick()`，或在 React 中用 `flushSync` 提交。动画测量起点和终点，`direction` 不决定目标卡片。返回后把焦点还给原卡片。两张封面的宽高比不同时，图片等比填满移动中的画框，超出部分居中裁切，不会拉伸。不支持 View Transitions 时，WAAPI 让新封面在相同的边界之间移动；启用减少动效时则直接切换。

Design Lab 的“页面切换”样例展示作品网格的往返效果。

### 方向、背景策略、局部范围与回退

- **方向（`direction`）**：支持 `'forward' | 'backward' | 'up' | 'down'`（默认 `'forward'`）。在 `:dir(rtl)` 下，水平位移与 `curtain` 渐变角度会自动镜像翻转。
- **同背景静止保护（`contentTarget`、`background`、`[data-neoverse-page-content]`）**：在默认 `background: 'auto'` 下，`fade`、`glide`、`depth`、`veil` 与 `morph` 会自动解析 `contentTarget` 或 `[data-neoverse-page-content]`，仅对透明内容插槽施加 `nv-page` 快照，而让卡片底板、页面背景与外围壳层完全保持静止。仅当新页面拥有不同底色时传 `background: 'surface'`，或选用整体切换预设（`slide`、`push`、`curtain`、`iris`）。
- **平滑元素匹配（`[data-neoverse-page-morph]`）**：在前后两页对应的持久或同类元素上标注相同的 `data-neoverse-page-morph="<key>"` 属性。启用 `variant: 'morph'` 时，运行时会临时分配确定性的 `nv-morph-<key>` 快照名（带重名去重保护并在结束或中断时自动清理）；当 `document.startViewTransition` 不可用时，回退为非粘滞的 WAAPI FLIP 变换。
- **局部区域快照（`target`、`scope`、`resizeTarget`）**：传入 `target`（`scope` 默认 `'auto'`，也可显式指定 `'region'`）时，仅在该容器范围内分配 `view-transition-name: nv-page` 并停用 `root` 快照。外围导航栏、工具栏与侧栏保持实时可交互，且 `::view-transition-group(nv-page)` 会继承容器圆角（`--neoverse-page-transition-radius`）。`resizeTarget` 默认使用局部容器，在快照就绪后平滑调整容器高度。
- **视口快照**：长页面可使用 `scope: 'document'`。此时不使用显式指定或自动发现的内容插槽，仅在传入 `resizeTarget` 时调整容器高度。整页共享背景时，旧视口保留在新页面下方，避免过渡期间露出浏览器底色。
- **遮罩与模糊回退**：缺少 `CSS.registerProperty` 时，View Transitions 中的 `curtain` 自动回退为 `glide`，`iris` 自动回退为 `depth`。在 `no-filter` 或 `@supports not (filter: blur(1px))` 下，`veil` 与 `depth` 会跳过模糊通道。
- **实时区域（`nativeSnapshot: false`）**：即使浏览器支持原生 View Transitions，也在 `target` 上使用标准预设的 WAAPI 路径。局部编辑需要保留容器自身的裁剪与层叠顺序时，可以使用此选项。
- **WAAPI 局部回退**：不支持 `document.startViewTransition` 且传入 `target` 时，通过 Web Animations API（`fill: 'none'`）播放新页面入场，确保结束后不锁定极光玻璃的背景采样。

### 粒子消散（`variant: 'dissolve'`）

1. **WebGL 粒子消散**——显式选择 `variant: 'dissolve'`，或在未指定 `variant` 且存在 `dissolveSource` / `[data-neoverse-dissolve]` 时启用。浏览器支持 WebGL2 时，离场元素会被光栅化（可用时使用实验性 HTML-in-Canvas 捕获，否则生成主题色合成尘埃），并在指针透明的全屏画布上侵蚀为细尘；进入区域稍后淡入（`--neoverse-motion-particle-enter-delay/-duration`）。可用 `particleDissolvePresets`（`high` / `medium`）继续调节采样密度。
2. **交叉淡化**——不支持 WebGL2 或设置 `particle: 'crossfade'` 时，回退为 `fade`。
3. **普通更新**——减少动效或无可用的 View Transition 宿主时，直接执行 DOM 更新。

可用 `particle: 'capture' | 'synthetic' | 'crossfade' | false` 强制指定消散管线。

保证：

- **可中断**——新调用会在当前帧跳过正在运行的动画；快速导航从不排队。
- **并行**——动画期间每一层都是 `pointer-events: none`；旧页面仍在过渡时，新页面已可交互。
- **稳定 chrome**——使用 `target` 限定局部区域，或为持久元素指定 `view-transition-name` 避免状态间闪烁。

## 变量参考

| 组 | 值 |
| --- | --- |
| 时长 | `fast` 140ms · `standard` 240ms · `expressive` 420ms |
| 缓动 | `linear` · `standard` · `emphasized` · `accelerate` · `spring` |
| 距离 | `near` · `mid` · `far`（space-2 / space-4 / space-8） |
| 页面 | `duration` 360ms · `expressive` 520ms · `exit` 140ms · `enter` 240ms · `delay` 120ms · `blur` 8px |
| 粒子 | `duration` 910ms · `enter-delay` 455ms · `enter-duration` 234ms |

架构与贡献说明见 [Neoverse-UI 仓库](https://github.com/SSJ-ZYJ/Neoverse-UI)。
### 局部景深切换

在同步更新内容之前调用 `captureDepthTransition(view, snapshotLayer, options)`，更新渲染完成后执行返回的回调。将实际内容与空的绝对定位快照层放在同一个裁剪区域中，快照层不拦截指针事件。可通过 `origin` 指定缩放中心，通过 `direction: 'backward'` 反转方向。卸载时用 `stopDepthTransition(snapshotLayer)` 清理。开启减少动态效果时跳过动画，不启动整页过渡。
