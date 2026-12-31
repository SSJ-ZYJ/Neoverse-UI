# Aurora Glass 光学人工验收

Status: adopted

核对日期：2026-12-06。自动光学门禁按 [测试指南](../../../docs/testing/README.md) 运行；本计划只追踪 [旧测试方案](../archives/glass-test-plan-2026-11-10.md) 归档后仍未关闭的事项。SwiftShader 结果不计作真机性能或人工视觉验收。

| 未决事项 | 关闭条件 |
| --- | --- |
| 实时背景下的视觉验收 | 在实际候选上观察滚动及背景变化时的边缘、颜色和模糊，覆盖实时 DOM 与 Canvas；按 [Glass 修复约束](../../../docs/architecture/material-standards.md#glass-repair-guardrails) 记录观察，不以颜色响应代替空间折射证据。 |
| 硬件 GPU 上的视觉与性能 | 在真实设备检查浅色和深色主题，记录代表控件滚动与主题切换的观察和性能数据，注明候选版本、浏览器、显卡及未覆盖的场景。 |

## 0.2.0 历史对照取舍

取消旧版输出颜色作为验收基准。0.2.0（`5674b0f`）以 `SRC_ALPHA` 和 `ONE_MINUS_SRC_ALPHA` 混合着色器输出；当前边缘按实际背景提亮，深色不额外增加饱和度。沿用旧版灰色、浅色背景上八个锚点的固定 RGB 误差会把合成方式的预期差异判为回归。保留浅色输入令牌检查和[当前光学标准](../../../docs/architecture/material-standards.md#aurora-glass-edge-reflection)，不恢复历史截图，不声称逐像素一致。

其余两项均有真机证据后，将该计划归档并链接验收记录。
