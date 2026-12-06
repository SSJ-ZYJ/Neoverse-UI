# Neoverse-UI 0.6.0 布局实验与消费验收

Status: adopted

## 实施边界

- [JSON 布局实验](../../../docs/architecture/README.md#experimental-json-layout) 留在 Design Lab，不增加公开包、依赖或稳定 API。版本 1 校验组件、属性、断点、节点 ID、动作注册表与输入规模。渲染使用 Vue 和 React 现有组件，不接受 HTML、URL、任意样式或模块导入。
- [浏览器回归](../../../tests/e2e/accessibility/layout-schema.spec.ts) 检查同一套 JSON 在窄屏与宽屏的布局变化、节点与焦点保持、键盘动作。单元测试检查错误输入、限制和双方服务端文本转义。
- [局部重排回归](../../../tests/e2e/accessibility/app-shell.spec.ts) 在 DOM 提交后的微任务取样，避免 Linux WebKit 负载较高时等到下一帧才读已结束的动画；没有延长动效、跳过测试或修改断言阈值。
- [Playground 预览动效回归](../../../tests/e2e/playground/playground-preview-motion.spec.ts) 从原用例文件单独归档，保持测试内容并符合测试文件行数预算。

- [组合示例回归](../../../tests/e2e/playground/playground-specimens.spec.ts) 更新了 L3 后仍要求透明底的旧断言，分别检查 Glass 的背景与模糊、Solid 的背景与无模糊，不改示例样式。
- [终端回归](../../../tests/e2e/components/terminal.spec.ts) 等字体和初始布局稳定后再测展开的 ResizeObserver 通知；原上限仍是两次。桌面和移动端各复测四次，每次均为一次通知。

## 真实消费项目

两个项目均使用本次 UI 工作区的构建产物，在隔离副本运行。Neoverse 的 /focus 与 XCA-Portal 的 /about 在 390px、1440px 均通过 Chromium 检查：启用和禁用 JavaScript 时都只有一个 main 地标，且无横向页面溢出。未修改两个消费仓库或接管其已有开发进程。前序阶段对移动导航、Shell 区域排列、编辑内容和焦点保持的证据见 [L3](layout-l3-2026-12-05.md) 与 [L4–L5](layout-l4-l5-2026-12-06.md)。

## 本地门禁

- 在仓库 CI 使用的同一 Playwright Linux 镜像，使用 Bun 1.4.5、Node.js 24 及 frozen lockfile 执行 release:check，验证源码、类型、单测、构建及八个可发布包。CI 脚本测试 24 项通过，工作流 YAML 通过固定版本的 actionlint。
- Windows CI 交互范围 260 项通过，6 项按原条件跳过；Linux SwiftShader 光学 smoke 14 项通过。Linux Chromium 三个分片结合修正后定向回归，共 1,138 项通过、24 项按原条件跳过。Firefox 与 WebKit 各跑六个分片，结合修正后对 WebKit 重排用例的定向复测，各 332 项通过、1 项按原条件跳过。
- 新增 Schema 浏览器用例在 Linux Chromium、Firefox、WebKit 通过。只有组合示例、终端采样、重排采样三个测试在全量运行后修正并定向复测；其余结果复用原分片，不重复跑全量。
- 以上是对未提交工作区的本地验收，不代表 GitHub Actions 已执行，不包含发版、推送或提交。
