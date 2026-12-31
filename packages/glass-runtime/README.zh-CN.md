# @neoverse-ui/glass-runtime

[English](README.md)

<!-- Source: packages/glass-runtime/README.md -->
<!-- Source-SHA256: 7a291d5cc6ea9cb6153533f4ec3efd6928a90d453b6f9300db87f2fef36dbe8d -->

Neoverse-UI 的共享、可选、方向性极光玻璃（Aurora Glass）边缘增强。极光玻璃是唯一的共享玻璃材质；Light / 轻薄、Standard / 标准与 Immersive / 厚实层级共享同一名称。展示标签从 `@neoverse-ui/tokens` 的 `glassMaterial` 获取；详见[材质标准](../../docs/zh-CN/architecture/material-standards.md)。包与渲染器标识保持稳定。

浅色与深色模式共用 WebGL 边缘合成，在浏览器支持时按比例提亮下方实际颜色。边缘不采样或偏移邻近像素；表面色调、模糊与阴影仍由 CSS 负责。详见[材质标准](../../docs/zh-CN/architecture/material-standards.md#光学与主题)。

不透明度、裁剪与浮层遮挡仍然生效。Light 对左上与右下做适度聚焦；深色按钮保留其聚焦高光。减少透明度会禁用渲染器。CSS 回退使用仅含 alpha 的渐变遮罩与背景亮度。历史 `native` 后端仍是显式 API 选项，但不得把全表面 SVG 位移设为默认，也不得用它进行[修复守则](../../docs/zh-CN/architecture/material-standards.md#glass-修复守则)所述的 Glass 修复。

WebGL 渲染器还识别共享的 Input、Textarea、Select、选择控件与 Disclosure 类，以及 `UiTable`、正文表格与正文 details。渲染器只绘制整张表的外缘，不再在滚动时逐格测量、监听和绘制。行分隔和整表唯一的背景滤镜由 CSS 负责。使用 CSS 边缘时，由表格自身绘制外缘，不在末行叠加高光。表单面板使用[浮层规范](../../docs/zh-CN/architecture/overlay-contract.md)所述的共享 CSS 边缘场。可选的历史 `native` 后端不会把位移滤镜扩展到这些隐式控件、折叠内容与表格表面。弹出层或模态框内的原生文本输入、折叠内容与表格保留既有内嵌样式，因为共享画布无法触达它们。

玻璃边缘自动跟随文档、嵌套滚动区域、遮罩、吸顶元素与固定控件，无需逐页配置。一个 WebGL 上下文绘制全部边缘。透明滚动区域保留渐隐效果，高光与可见页面混合，避免浅色控件出现暗边。支持 CSS 锚点定位时，边缘随原生滚动同步移动。

文档滚动时，渲染器按视口高度为普通文档流中的表面分区，重新测量视口附近的表面、固定和吸顶控件以及长面板。无遮挡且静止的固定图层可复用边缘。嵌套滚动、布局变化和边缘动效会使分区失效，停止滚动后重新检查整页。调用方无需管理滚动计时器。

配合对应版本的 Tailwind，若极光玻璃 `UiCard` 和继承其材质的 `UiTable` 均高于视口，卡片在文档滚动期间暂时停止背景采样，保留底色和阴影，停稳后恢复对应层级的滤镜。即使 WebGL 初始化失败，该行为仍然生效，不会启用截取时的不透明回退。

`data-neoverse-glass-edge-pass="css"` 显式要求容器及其 DOM 后代使用 CSS 边缘。请使用配套版本的 `@neoverse-ui/tailwind` 绘制这些边缘。
遇到非矩形裁剪、模糊以外的滤镜或投影无法覆盖的遮罩时，渲染器自动为受影响的表面启用局部 CSS 边缘。浏览器对边缘与主体一起应用效果，其他表面仍可使用 WebGL。

固定尺寸、单行且仅包含文本的读数可使用 `data-neoverse-static-readout` 标记。文本节点替换不唤醒边缘渲染，结构和属性变化仍会被跟踪。仅当文本无法影响周边几何位置或遮挡关系时使用该标记。

动画跟踪会重绘移动的边缘与遮挡物。仅改变背景位置与纯绘制属性的动效仍留在 CSS；非 Glass、非遮挡物后代上的纯视觉动效（transform、opacity、filter）以及 `::view-transition` 遮罩不会空转边缘重绘。能通过几何边界排除遮挡时，远处普通元素的淡入淡出与位移不会强制重绘整场边缘；运动经过边缘时仍更新遮挡。会改变布局的 CSS/WAAPI 动画（包括会推挤相邻 Glass 控件的非 Glass 兄弟元素、`details::details-content` 展开以及 `neoverse-motion-start` 事件）会在整份文档范围内被跟踪。会移动表面、裁剪区域或遮挡物的滚动与活跃动效在同一显示帧内合并更新。只有被动的视口缩放仍限制在约 60 fps。元素 `ResizeObserver` 回调会在绘制前同步重绘，动效结束时必定补绘一帧落定帧。

表面几何通过方向基向量跟踪二维 CSS 变换（`rotate`、`scale`、`zoom`、`transform` 矩阵）。百分比半径按宽、高分别计算，圆弧半径按 CSS §4.5 等比收紧。椭圆圆角、自定义超椭圆指数、透视与空间变换自动使用局部 CSS 边缘，不再按二维圆弧近似。

渲染器在 `filter: blur(...)` 过渡期间平滑衰减边缘不透明度，避免 `position: fixed` 表面被非包含块的 `overflow: hidden` 祖先错误裁剪，并将原生顶层元素（`:popover-open`、`:modal`、离场中的 `overlay: auto`）排除在文档 WebGL 画布之外但继续作为遮挡物保留，防止在局部 CSS 边缘背后画出延迟的双重边缘。

## 按需分配光学资源

`mount()` 只建立观察。首个可绘制且符合条件的 Glass 表面出现时才分配共享画布、WebGL 上下文、Shader Program 与 Buffer。隐藏或完全透明的表面不会让 WebGL 保持激活。最后一个符合条件的表面消失或调用 `destroy()` 时，渲染器释放画布、上下文、原生 SVG 滤镜与缓存映射；支持 `WEBGL_lose_context` 时会显式释放上下文。整页暂停期间仍可分配画布，但在调用 `resume()` 前保持空白。

即使 `body` 设置了定位，文档画布仍按视口尺寸绘制。默认像素比上限为 3，按该上限计算的缓冲区超过 4,194,304 像素时改为 2。可通过 `maxDevicePixelRatio` 覆盖，仍受设备绘制能力限制。WebGL1 按片元统一变量容量调整轮廓数量。片元精度不足或程序初始化失败时保留 CSS 边缘，下一次挂载时重试。

边缘色与强调色令牌除 sRGB 颜色外还接受 `hsl()`、`oklch()` 和 `color(display-p3 ...)`。渲染器按令牌所在作用域的配色方案解析 `light-dark()`，并将结果转换到 sRGB 绘制空间。

## 为页面过渡暂停边缘重绘

`suspend()` 与 `resume()` 是用于整页位移或不透明度过渡的可选轻量路径。调用 `suspend()` 会清空边缘图层、撤回待执行帧，并停止自动重绘，避免旧描边留在视口上。传入 `suspend({ exclude })` 会跳过正在过渡的子树，并保留 Dock 等常驻表面的描边。视口或保留表面尺寸变化时，WebGL 只重绘未排除的表面。`resume()` 对落定后的 DOM 执行完整刷新。两者都是幂等的，现有调用方无需修改。

暂停会取消待执行的滚动更新。整页暂停期间，即使显式调用 `refresh(true)`，画布也保持空白。带有排除项时，`refresh()` 只更新保留区域。

```ts
// 整页位移/不透明度过渡开始时（排除滑动中的路由容器）：
renderer.suspend({ exclude: routeContainer });
// 过渡落定后调用；同时设置兜底超时，防止后台标签页中
// transitionend/animationend 事件始终不触发：
renderer.resume();
```

轻量路径只适用于位置与不透明度变化。暂停期间发生层叠顺序或顶层（popover/modal）变化时，调用 `resume()`，或在有排除项时调用 `refresh()`。不要在表面缩放或打开浮层的过渡中使用暂停。减少透明度与 WebGL 上下文丢失在暂停期间仍会释放画布。

## 边缘遮挡

默认情况下，如果周围内容不会遮住边缘，卡片或 Dock 移动时就能跳过命中测试。渲染器检查兄弟分支，包括超出父元素边界的内容，并复用已知动效范围之外的边界。滚动、DOM 变化或新动效都可能使这些边界失效。无法确定几何关系或检查开销过大时，渲染器会向浏览器查询绘制顺序。无需自行监听视口，也不要求整页可见。

滚动时重新检查可能发生的重叠，不再把所有表面视为发生了层叠顺序变化。对指针透明的表面未出现在命中栈中时，渲染器按 CSS 层叠关系判断普通内容是否盖住它。前景遮挡和溢出裁剪共用最多 8 个轮廓。超过设备容量时，受影响表面改用局部 CSS 边缘，直到所有轮廓都能放下。

如果区域内只有渲染器跟踪的表面和显式遮挡物能覆盖玻璃边缘，可从 `@neoverse-ui/glass-runtime` 导入 `surfaceOcclusionProps`，在容器上使用 Vue 的 `v-bind="surfaceOcclusionProps"` 或 React 的 `{...surfaceOcclusionProps}`。表面不重叠时会跳过命中测试，重叠时仍按原方式探测边缘。普通内容也可能遮住边缘时，请勿使用此绑定。

保证位于普通 Glass 表面之上、且对指针透明的浮层，可通过 `data-neoverse-glass-occluder="topmost"` 选择启用边缘遮挡。不要把这个标记用在可能位于那些表面下方的浮层上。该标记控制可见性，不采样也不折射背景像素。普通的 `data-neoverse-glass-occluder` 元素也会加入矩形追踪，因此位于五个固定采样点之间的窄遮挡层也能被发现，且其位置变化会使遮挡缓存失效。

通过 `@neoverse-ui/motion` 启动的原生 View Transition（`<html>` 带 `data-neoverse-view-transitioning`）会在快照截取与交叉淡化期间隐藏边缘与增色图层，CSS 层级模糊不变。渲染器监听该属性，在过渡开始与结束时以新遮挡关系重绘。

若只截取正文，在文档根元素上用 `view-transition-name: none` 关闭根快照，并向 `suspend({ exclude: page })` 传入被截取的子树。画布继续绘制子树外的静止表面，从整页暂停切换过来时同样生效。整页快照与主题切换仍隐藏画布。

每次重绘时，同一滚动区域内的边缘共享祖先裁剪测量结果。祖先的 `clip-path: inset(...)` 边界也会与画布裁剪区域求交。下一次重绘会重新测量裁剪边界，避免嵌套滚动或揭示过渡在裁剪区域外绘制边缘或留住旧位置的边缘。

浏览器页面缩放与视口尺寸调整遵守常规的边缘重绘频率上限。最后一次尺寸变化仍会排队，重绘时使用最新的几何位置与像素比。根元素的标记值不变时，继续复用调色板缓存。

运行时单测覆盖 WebGL 选择、上下文丢失与恢复、共享画布复用、帧调度与减少透明度切换。Chromium 集成测试检查保留的 CSS 模糊、渲染器所有权以及无 WebGL 回退。独立的 Linux Chromium + SwiftShader 套件记录三种层级、两种主题下固定背景、滚动 DOM 与重绘画布的亮暗像素差值，用于边缘连续性、角部响应与内部泄漏诊断。它不以 0.2.0 逐像素匹配为目标，也不能证明空间折射。最终外观、实时背景行为与性能仍需人工渲染验收。

```sh
bun add @neoverse-ui/glass-runtime
```

```ts
import { createGlassRenderer } from '@neoverse-ui/glass-runtime';

const renderer = createGlassRenderer();
renderer.mount();
```

材质规范与运行时说明见 [Neoverse-UI 仓库](https://github.com/SSJ-ZYJ/Neoverse-UI)。