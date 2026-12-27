# @neoverse-ui/overlay-runtime

[English](README.md)

<!-- Source: packages/overlay-runtime/README.md -->
<!-- Source-SHA256: e95f6711bba3ee19d78c3f790ea3db5732aa8ea20a2837b66206526e80d4c560 -->

与框架无关的 DOM 运行时，为 Neoverse-UI 顶层浮层提供定位能力。

它负责锚定定位、Popover API 回退、滚动与缩放跟踪，以及回退路径上的轻触关闭行为。组件状态、语义与焦点策略仍由框架适配层负责。

## API

- 在嵌入式 Chromium 宿主中，挂载控件前调用 `installCssZoomGeometry(window)`。仅在旧版 CSS 缩放模式下将 `Element` 矩形归一到视口坐标。可以重复调用，标准浏览器保留两个原生方法。
- `resolveAnchoredPosition` 在不访问 DOM 的情况下计算视口位置。
- `positionAnchoredOverlay` 更新已打开面板的 CSS 自定义属性。
- `showAnchoredOverlay` 打开面板、完成定位，并安装跟踪与关闭处理器。
- 传入 `contextMenu: { viewportInsets: { bottom: 96 } }` 可为底部固定栏预留 96 个 CSS 像素。可选的 `top`、`right`、`bottom` 和 `left` 作用于两级菜单。`showContextSubmenu` 让子菜单跟随打开它的菜单项。同一文档中新打开的上下文菜单会关闭前一个菜单，不把焦点送回原触发器。
- `hideAnchoredOverlay` 关闭面板并移除处理器。
- `stopOverlayTracking` 在清理阶段为已捕获的面板移除处理器。
- `supportsPopover` 与 `isOverlayOpen` 提供原生/回退状态检查。
- `getOverlayPhase(document)` 检查当前文档中的浮层，包括传送到其他节点的锚定浮层、子菜单和对话框。只要仍有浮层打开就返回 `open`；全部关闭但仍在离场时返回 `exiting`；离场结束后返回 `closed`。
- 可在菜单选择回调中调用 `await waitForOverlayExit(document, { signal })`。它等到下一个任务再判断受控菜单是否关闭，随后按实际过渡等待最后一个浮层离场，完成时返回 `closed`。浮层保持打开或重新打开时返回 `open`；可选的 `signal` 中止等待时返回 `aborted`，不会关闭浮层或影响其他调用。是否启动页面过渡由消费项目决定。
- `openOverlayWithMotion` 与 `refreshOverlayExit` 驱动共享元素揭示与离场重采样；`closeModalWithMotion`、`openModalWithFocusOrigin` 与 `ownsDocumentModalKeyboard` 管理原生模态对话框。
- `installFocusModality`、`markPointerModality`、`markControlPointerFocus`、`isKeyboardModality`、`focusElement`、`installAnchoredPortalTabOrder` 与 `trapModalTabKey` 在适配器间共享指针/键盘焦点策略。
- `createImagePreviewHandoff`、`createDrawerController` 与 `bridgeAnchoredPortalScope` / `bridgeDialogMaterialScope` / `bridgePortalMaterialScope` 支持预览飞行动画、抽屉与材质作用域桥接。
- `resolveCalendarWeekStart`、`calendarDateParts`、`calendarDateString`、`calendarDateBounds`、`calendarPeriodOptions`、`changeCalendarPeriod`、`clampCalendarDate`、`parseCalendarDate`、`focusCalendarChoice` 与 `navigateCalendarChoices` 支撑 Date Picker 网格；`filterComboboxOptions` 与 `filterCommandItems` 提供可选选项匹配。

`AnchoredOverlayOptions` 提供触发器与面板元素、两者的间距和位置 CSS 变量名、可选的宽度匹配与放置方式、回退打开类，以及可选的关闭回调。它还接受替代 `trigger` 的光标 `point` 锚点、`focusReturn`、`previousFocus`、带 `containedElements` 的 `manual` popover、用于文档层浮层的 `topLayer: false`，以及 `onDismiss(reason)` 回调。放置方式为 `auto | bottom-start | bottom | bottom-end | top-start | top | top-end | left-start | left-end | right-start | right-end`；`auto` 可以向上翻转，所有位置都会限制在视口内。面板可见性 CSS 与组件状态由适配层负责。

```ts
import { resolveAnchoredPosition } from '@neoverse-ui/overlay-runtime';

const position = resolveAnchoredPosition({
  trigger: { top: 10, right: 110, bottom: 50, left: 10, width: 100, height: 40 },
  overlayWidth: 200,
  overlayHeight: 100,
  viewport: { width: 800, height: 600 },
  gap: 8,
  placement: 'auto',
});
```

运行时只在执行元素操作时需要浏览器 DOM。服务端消费项目可以安全导入此包并调用 `resolveAnchoredPosition`。清理时传入已捕获的挂载面板；不要依赖卸载后仍被填充的框架 ref。受控适配层必须根据父级持有的 `open` prop 处理关闭请求。