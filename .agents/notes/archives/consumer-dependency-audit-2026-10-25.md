# 消费项目依赖审计与尺寸验证

Status: historical

已归档的过程记录。当前消费尺寸基线见[消费项目组件尺寸](../../../docs/architecture/consumer-sizing.md)，当前发布基线见 [0.5.0 发布记录](../../../docs/releases/release-0.5.0.md)。本文保留当时的依赖来源、锁定版本与验收边界；其中的版本号是当时快照，不是当前要求。

## 消费项目依赖审计（2026-10-25）

此处区分安装来源与源码成熟度，不要求所有项目统一使用 npm。当前官方发布基线见[发布说明](../archives/release-0.3.1.md)；相同 manifest 版本不代表本地 `file:` 构建与已发布 tarball 相同。

| 消费项目 | 直接来源及锁定 / 已安装版本 | 复现边界 |
| --- | --- | --- |
| Neoverse | npm：Glass / Motion 0.2.1，Tailwind / Tokens / Vue 0.3.0；传递 Overlay Runtime 0.3.0 | 六包锁定完整性与官方一致，无嵌套 UI 安装副本，不依赖兄弟源码 |
| Neoverse-Doc | 六包仍为 0.1.0；Tokens / Motion / Glass 改为精确 npm 0.1.0，React / Tailwind / Giscus 继续本地 tarball | 前三包官方 SHA-512 与原 tarball 完全相同，Motion / Tokens overrides 同步；其余三包仍依赖被 UI Git 忽略的 `.release/packages/`，现有 CI 未获取它们，干净 checkout 不能独立安装 |
| Neoverse-Slides | 六个 UI 包使用兄弟仓库 `file:`；Glass / Motion 0.2.1，其余 0.3.0；业务子包另用 `workspace:*` | UI 不属于本站 workspace；CI 未检出兄弟 UI。`ui:sync` 同步生成物并复制 vendor CSS，不会固定源码提交 |
| XCA-Portal | 六个 UI 包的 direct / overrides 使用兄弟仓库 `file:`；Glass / Motion 0.2.1，其余 0.3.0 | CI 联合检出固定 UI `82d0614`，本地 UI 已在后续提交；本地 Echo 验证不等于该固定组合的 CI 验证，不擅自移动消费者 SHA |

Doc 的官方 `react@0.1.0`、`giscus-theme@0.1.0` 返回 404；官方 `tailwind@0.1.0` 与原锁定 tarball 完整性不同，不能视为同制品来源替换。完整升级跨越 0.1 → 0.2 → 0.3，涉及 Token / Motion / Glass、chrome 删除、Dock 默认材质及共享尺寸，须另行迁移并验收真实页面，不添加兼容 shim。Doc 的 `sync:ui-assets` 只复制已安装 Giscus CSS，不能解决历史制品缺失。

目录审计：Doc 六个根包无嵌套 UI 副本；Slides 的 web/theme Vue 和 Tailwind 链接指向相同缓存实体，另有 Motion → Tokens 嵌套锁条目。XCA 有 17 个 UI 目录（Tokens ×7、Motion ×4、Tailwind ×2、Overlay ×2、Vue ×1、Glass ×1），同名 manifest 为硬链接，不能按目录数认定为不同版本。共享同步器已覆盖嵌套副本；此轮未改动 Slides / XCA 的开发依赖方式、锁文件或现有用户工作。

## Doc 迁移跟进（2026-10-29）

上述 10 月 25 日记录保留为历史。Doc 现已切换六个精确 npm 依赖及对应 overrides：Tokens / Tailwind / React 0.3.0，Motion / Glass 0.2.1，Giscus 0.2.0，不再依赖历史 tarball。正式包与本地候选分别完成隔离构建和真实阅读/首页回归；原工作区 frozen install 通过。候选使用共享同步器（新增 Giscus 支持），不复制第二份同步逻辑。RSC 适配、81 项候选单测与未验收边界见[本轮消费迁移](../archives/consumer-migration-2026-10-29.md)。未修改 Slides / XCA 的来源或 CI 固定 SHA。

## Dock 尺寸验证（2026-10-16）

- Dock 尺寸一致性、语言切换、md/lg 缩放和 React 交互检查共 25 项通过；1 项仅桌面展示检查在手机跳过。预编译消费 CSS 与 Playground shell/frame 的标准、紧凑示例几何一致，覆盖中英文及深浅主题。
- 全量构建、UI 类型检查、共享接口检查、相关 Biome/Stylelint 检查通过；Tokens 单测 32 项通过。
- 核对 Neoverse 的 `BottomDock.vue` 继续使用现有 `scale="md"`，本地包通过 link 指向本仓库，已确认安装路径可读取新尺寸 Token；Neoverse 类型检查通过。消费源码保持原样，本次未启动消费项目服务或进行产品截图验收。

## 消费验证记录（2026-10-12）

- Neoverse-UI 全量构建、TypeScript 检查、共享接口检查和相关 CSS lint 通过；Tokens 与同步脚本单测 36 项通过。
- Vue/React 默认尺寸、所有模块在深浅主题/中英文/shell/frame 的比例、桌面与手机根字号和 Dock 缩放检查共 34 项通过。
- Neoverse-Slides `bun run check`、`bun run test:ui-size`、`bun run build:portal` 通过。真实页面的导航与小按钮为 32px / 14px，输入与选择控件为 40px / 14px，1440px 和 390px 视口均无横向溢出。
- UI 构建 CSS、Slides 已安装 CSS、开发 vendor CSS 和静态输出 vendor CSS 的 SHA-256 一致。没有提交代码或发布包。
- 扩展运行当时已有的 `control-identity.spec.ts` 时发现 8 项深色材质颜色/阴影断言失败；这些不属于尺寸断言，本次未修改材质规则，也不声称完整视觉检查已通过。该 spec 已随 `tests/visual` 移除。
