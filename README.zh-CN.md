<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/neoverse-white.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/images/neoverse.svg">
    <img src="docs/images/neoverse.svg" alt="Neoverse" width="320">
  </picture>
</h1>

**Neoverse-UI：适用于 Vue 3 和 React 19 的组件库**

用同一套组件搭建表单、导航、浮层和页面布局。切换实体、磨砂和极光玻璃时，无需改写组件结构。

<p align="center">
  <a href="https://vuejs.org"><img alt="Vue 3" src="https://img.shields.io/badge/Vue-3-42b883?style=flat&amp;labelColor=132134&amp;logo=vue.js&amp;logoColor=f4f8fc"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?style=flat&amp;labelColor=132134&amp;logo=react&amp;logoColor=f4f8fc"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-8c9bff?style=flat&amp;labelColor=132134&amp;logo=typescript&amp;logoColor=f4f8fc"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat&amp;labelColor=132134&amp;logo=tailwindcss&amp;logoColor=f4f8fc"></a>
  <a href="https://bun.sh"><img alt="Bun" src="https://img.shields.io/badge/Bun-runtime-f7df1e?style=flat&amp;labelColor=132134&amp;logo=bun&amp;logoColor=f4f8fc"></a>
</p>

[Vue 快速接入](#vue) · [React 快速接入](#react) · [Tailwind CSS 4](packages/tailwind/README.zh-CN.md#tailwind-css-4) · [中文文档](docs/zh-CN/README.md) · [English](README.md)

</div>

<!-- Source: README.md -->
<!-- Source-SHA256: 3ba5981f1502024bd6c52f31324055c0c17100827a1677a0e6b1aeded04606cd -->

> [!WARNING]
> **当前开发版本尚未经过测试**。组件 API、交互行为等方面可能存在破坏性变更，部分组件的样式也可能调整。

## 快速开始

在已有项目中，**只读所用框架对应的一节即可**。两个示例都实现一张卡片，包含带标签的输入框和清空按钮。

`index.css` 已经编译好，不需要安装 Tailwind，也不用配置源码扫描。如果项目已经使用 Tailwind CSS 4，并且需要在自己的页面里使用语义工具类，请改用 [Tailwind 接入方式](packages/tailwind/README.zh-CN.md#tailwind-css-4)，**不要再引入 `index.css`**。

### Vue

适用于 Vue 3.5 及以上的 3.x 版本。

```sh
bun add @neoverse-ui/vue
```

在 `src/main.ts` 中引入一次样式：

```ts
import '@neoverse-ui/vue/index.css';
```

在 `src/App.vue` 中使用以下组件：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { UiButton, UiCard, UiField, UiInput, UiStack } from '@neoverse-ui/vue';

const name = ref('');
</script>

<template>
  <UiCard>
    <UiStack>
      <UiField v-slot="{ controlAttrs }" control-id="display-name" label="显示名称">
        <UiInput v-bind="controlAttrs" v-model="name" />
      </UiField>
      <UiButton :disabled="!name" @click="name = ''">清空</UiButton>
    </UiStack>
  </UiCard>
</template>
```

[检查接入结果](#检查接入结果) · [Vue 指南与 Nuxt 配置](packages/vue/README.zh-CN.md)

### React

适用于 React 19 和 React DOM 19。

```sh
bun add @neoverse-ui/react
```

在 `src/main.tsx` 或框架加载全局样式的入口模块中引入一次样式：

```ts
import '@neoverse-ui/react/index.css';
```

在 `src/App.tsx` 中使用以下组件。如果项目使用 React Server Components，请把示例放在客户端组件中。

```tsx
import { useState } from 'react';
import { UiButton, UiCard, UiField, UiInput, UiStack } from '@neoverse-ui/react';

export default function App() {
  const [name, setName] = useState('');

  return (
    <UiCard>
      <UiStack>
        <UiField controlId="display-name" label="显示名称">
          {(controlAttrs) => (
            <UiInput
              {...controlAttrs}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
            />
          )}
        </UiField>
        <UiButton disabled={!name} onClick={() => setName('')}>清空</UiButton>
      </UiStack>
    </UiCard>
  );
}
```

[React 指南](packages/react/README.zh-CN.md)

### 检查接入结果

启动项目的开发服务器。点击**显示名称**，焦点应移入输入框。输入名字后，**清空**按钮变为可用。点击按钮后，输入框清空，按钮再次禁用。

| 现象 | 检查方法 |
| --- | --- |
| 控件没有样式 | 在应用入口引入一次对应框架的 `index.css`，或自行编译 Tailwind 主题。两种方式只选一种。 |
| 点击标签后输入框没有获得焦点 | 为每个字段指定唯一的 `controlId`，把 `controlAttrs` 传给 `UiInput`，不要传给外层容器。 |
| 输入文字后按钮仍然禁用 | 输入框和按钮需要读写同一个状态。Vue 使用 `v-model`，React 使用 `value` 和 `onChange`。 |

## 主题与材质

主题决定配色，材质决定表面的质感。可以在已有的 `<html>` 标签上分别设置。下面的配置让颜色跟随系统，表面使用磨砂材质：

```html
<html lang="zh-CN" data-theme="system" data-neoverse-material="frosted">
```

| 设置 | 生效范围 | 可选值 |
| --- | --- | --- |
| `data-theme` | 文档根元素 | `light` 浅色、`dark` 深色、`system` 跟随系统 |
| `data-neoverse-material` | 整页或最近的局部区域 | `solid` 实体、`frosted` 磨砂、`glass` 极光玻璃（默认） |
| `surface` | 仅当前组件，不影响子组件 | `auto` 跟随所在区域。`glass-subtle`、`glass-elevated`、`glass-immersive` 分别指定轻薄、标准、厚实三个层级。 |

要让**卡片和里面的控件**都使用实体材质，用 `<section data-neoverse-material="solid">` 包住示例。只改卡片本身，则写成 `<UiCard surface="solid">`。如果切换区域材质后卡片没有变化，先检查是否显式设置了 `surface`。

三种材质都可以只用 CSS 呈现。可选的 [Glass Runtime](packages/glass-runtime/README.zh-CN.md) 用于增强符合条件的极光玻璃边缘。嵌套区域和浮层的规则见[共享材质解析](docs/zh-CN/architecture/material-standards.md#共享材质解析)。

## 组件

| 要做什么 | 建议从这些组件开始 | 参考 |
| --- | --- | --- |
| 布置页面 | `UiContainer`、`UiStack`、`UiGrid`、`UiSplitPane` | [响应式布局（英文）](docs/architecture/README.md#responsive-layout-primitives) |
| 编写表单 | `UiField`、`UiInput`、`UiSelect`、`UiCheckbox` | [标签、校验与状态](docs/zh-CN/architecture/form-control-contract.md) |
| 打开菜单或对话框 | `UiDropdownMenu`、`UiPopover`、`UiDialog` | [浮层定位、焦点与关闭](docs/zh-CN/architecture/overlay-contract.md) |
| 添加导航 | `UiDock`、`UiNavigationItem`、`UiSegmentedControl` | [Vue 导航](packages/vue/README.zh-CN.md#dock) · [React 导航](packages/react/README.zh-CN.md#dock) |
| 展示数据 | `UiStatCard`、`UiTimeline`、`UiStepFlow` | [Vue 示例](packages/vue/README.zh-CN.md#指标里程碑与步骤) · [React 属性](packages/react/README.zh-CN.md#反馈与展示) |
| 展示代码和终端 | `UiCodeBlock`、`UiTerminalSurface`、`UiTerminalPrompt` | [语言图标（英文）](docs/architecture/README.md#code-block-language-icons) · [终端组合](docs/zh-CN/architecture/terminal-composition.md) |

两个框架共用一份[完整组件清单](docs/architecture/README.md#vue-components)。各组件的成熟度和验证范围见[组件矩阵](docs/architecture/component-contract-matrix.md)。

### 接入注意事项

- **滚动条**：文档和局部滚动区域都使用 `UiScrollbar`。原生回退规则见[滚动条](packages/tailwind/README.zh-CN.md#滚动条)。
- **容器与阴影**：容器用 `UiCard` 或 `UiControlSurface`，凹槽用 `.ui-surface-well`，无需叠加白色内描边。外层容器裁切内容时，给 `UiTable` 和 `UiSegmentedControl` 的阴影留出空间。
- **分段控件**：用 `shape` 同时设置外框、选项和滑块的形状。外部托盘也沿用 `pill` 或 `rounded`，不要单独覆盖某一层的圆角。
- **动效**：展开、调整尺寸和页面过渡使用 [Motion 工具](packages/motion/README.zh-CN.md)。`motionDistances` 返回的是 CSS 变量名，用 `var(...)` 或 `resolveMotionDistance()` 获取长度。消散效果的 `data-neoverse-dissolve` 要直接放在消失的表面上。

## 软件包

| 包 | 提供内容 |
| --- | --- |
| [`@neoverse-ui/vue`](packages/vue/README.zh-CN.md) | Vue 3 组件 |
| [`@neoverse-ui/react`](packages/react/README.zh-CN.md) | React 19 适配器 |
| [`@neoverse-ui/tokens`](packages/tokens/README.zh-CN.md) | CSS 变量与名称映射 |
| [`@neoverse-ui/tailwind`](packages/tailwind/README.zh-CN.md) | Tailwind 主题与组件样式 |
| [`@neoverse-ui/motion`](packages/motion/README.zh-CN.md) | 动效角色与页面过渡 |
| [`@neoverse-ui/overlay-runtime`](packages/overlay-runtime/README.zh-CN.md) | 顶层定位与关闭 |
| [`@neoverse-ui/glass-runtime`](packages/glass-runtime/README.zh-CN.md) | 可选的极光玻璃边缘渲染 |
| [`@neoverse-ui/giscus-theme`](packages/giscus-theme/README.zh-CN.md) | Giscus 浅色与深色主题 |

## 升级与组件需求

各包独立管理版本。升级时一起更新项目直接引用的包，分别指定对应版本。
[0.7.1](docs/releases/releasing.md#071-release-record) 移除了 `.scrollbar-immersive` 和对应的原生滚动条样式覆盖。使用 `^0.7.0` 的项目请在升级前检查这项破坏性变更。
从 0.6.x 升级时，请先阅读 [0.7.0 迁移指南](docs/zh-CN/releases/migration-0.7.0.md)。

如果现有组件缺少可复用的功能，请在[提交组件需求](docs/architecture/component-requests.md)时说明消费项目的具体使用场景。

## Design Lab

以下命令用于**开发组件库本身**。只是在项目里使用组件时，无需运行。请在仓库根目录使用 Bun 1.5：

```sh
bun install
bun run dev
```

打开 Vite 输出的网址。修改 Vue、React 和 CSS 时页面会热更新，修改共享入口时可能重载。`bun run check` 运行[仓库检查](docs/testing/README.md#check-runner)。修改组件库前请阅读[架构说明](docs/architecture/README.md)和[贡献规则](AGENTS.md)。

### 部署设计实验室

1. 运行 `bun run build:playground:site`，静态站点会生成到 `apps/playground/dist-site`。
2. 在 EdgeOne Makers 中导入仓库，项目根目录保持为仓库根目录。[edgeone.json](edgeone.json) 通过[构建脚本](scripts/dev/makers-bun.sh) 选用仓库指定的 Bun 版本，安装依赖并构建站点。`/frame` 会重写到独立的 HTML 页面，无需常驻服务。
3. 绑定正式域名前，在预览域名打开 `/frame?lang=zh&theme=dark&material=glass#forms-input-group`，分别检查直接访问、刷新和 iframe 嵌入。

## 许可

Neoverse-UI 以 [Star And Thank Author License 2.0](LICENSE) 发布。
