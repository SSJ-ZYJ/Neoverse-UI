# @neoverse-ui/overlay-runtime

[English](README.md)

<!-- Source: packages/overlay-runtime/README.md -->
<!-- Source-SHA256: e90ce27a90bdd142151ce8b2450c6d57a2ad4f1a791694ed9ee6c6abbb89f7df -->

与框架无关的 DOM 运行时，为 Neoverse-UI 顶层浮层提供定位能力。

它负责锚定定位、Popover API 回退、滚动与缩放跟踪，以及回退路径上的轻触关闭行为。组件状态、语义与焦点策略仍由框架适配层负责。

## API

- 在嵌入式 Chromium 宿主中，挂载控件前调用 `installCssZoomGeometry(window)`。仅在旧版 CSS 缩放模式下将 `Element` 矩形归一到视口坐标。可以重复调用，标准浏览器保留两个原生方法。
- `resolveAnchoredPosition` 在不访问 DOM 的情况下计算视口位置。
- `positionAnchoredOverlay` 更新已打开面板的 CSS 自定义属性。
- `showAnchoredOverlay` 打开面板、完成定位，并安装跟踪与关闭处理器。
- `hideAnchoredOverlay` 关闭面板并移除处理器。
- `stopOverlayTracking` 在清理阶段为已捕获的面板移除处理器。
- `supportsPopover` 与 `isOverlayOpen` 提供原生/回退状态检查。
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