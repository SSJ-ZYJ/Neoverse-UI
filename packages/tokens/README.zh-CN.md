# @neoverse-ui/tokens

[English](README.md)

<!-- Source: packages/tokens/README.md -->
<!-- Source-SHA256: 6de1db22ee9da652f92f076a7fb5c6359518973829d3d3add9cff6467eb490e4 -->

Neoverse-UI 的设计变量、CSS 变量与变量名称映射。

```sh
bun add @neoverse-ui/tokens
```

通过以下方式使用生成的 CSS 变量：

```css
@import '@neoverse-ui/tokens/css';
```

TypeScript 消费项目可以从 `@neoverse-ui/tokens` 导入公开的变量名称映射。

`cssVariables.components` 下的 `profileCard` 控制头像与资料卡的配色，`detailList` 控制行间距、分列尺寸与内嵌底色，`distribution` 控制环图尺寸与分类颜色。`resolveDistribution(items, variant)` 以原始计数作为环图偏移量；条形图以最大值为基准比较各项，不累加可能重叠的分类。
## 材质家族

Neoverse-UI 提供三种地位平等且独立的材质：

- **不透明材质（Solid）**（`cssVariables.material.solid`）：基于原生 CSS 的不透明色阶、嵌套面板分层、分组控件抬升、语义按钮与状态底板。
- **磨砂材质（Frosted）**（`cssVariables.material.frosted`）：使用原生 CSS `backdrop-filter` 按角色柔化背景，支持半透明底色、嵌套去重模糊和不透明的主题回退色。
- **极光玻璃（Aurora Glass）**（`cssVariables.material.glass` / `glassMaterial`）：包含轻薄（`glass-subtle`）、标准（`glass-elevated`）与厚实（`glass-immersive`）三个层级的光学玻璃材质。

## 极光玻璃

极光玻璃（Aurora Glass）是唯一的共享玻璃材质。轻薄（Light）、标准（Standard）与厚实（Immersive）是它的层级，不是独立样式。稳定的技术 surface 标识仍分别为 `glass-subtle`、`glass-elevated` 与 `glass-immersive`；`glass-*` 不代表另一种玻璃样式。

消费端展示标签时使用共享元数据：

```ts
import { glassMaterial } from '@neoverse-ui/tokens';

glassMaterial.name.en; // Aurora Glass
glassMaterial.name.zh; // Chinese display name
glassMaterial.tiers.subtle; // { en: 'Light', zh: Chinese tier name }
glassMaterial.tiers.elevated; // { en: 'Standard', zh: Chinese tier name }
glassMaterial.tiers.immersive; // { en: 'Immersive', zh: Chinese tier name }
```

`tiers` 导出简短的层级名称；需要完整材质标签时与 `name` 组合使用。`zh` 条目保存供中文界面展示的本地化名称。CSS 类、变量与现有 TypeScript API 保留技术名称。光学数值与使用方式见[材质标准](../../docs/zh-CN/architecture/material-standards.md)。

架构、主题规范与贡献说明见 [Neoverse-UI 仓库](https://github.com/SSJ-ZYJ/Neoverse-UI)。