# Neoverse-UI 中文文档

Status: adopted

[English](../../README.md) · [组件清单](../architecture/README.md#vue-components) · [迁移指南](#升级)

## 开始使用

第一次接入时，选用项目对应的框架。先运行输入框示例，再按需配置主题、材质或 Tailwind。

| 项目 | 安装与示例 | 进一步配置 |
| --- | --- | --- |
| Vue 3.5 至 3.x | [Vue 快速接入](../../README.zh-CN.md#vue) | [Nuxt 配置](../../packages/vue/README.zh-CN.md#nuxt) · [Vue 组件指南](../../packages/vue/README.zh-CN.md) |
| React 19 | [React 快速接入](../../README.zh-CN.md#react) | [服务端渲染与客户端交互](../../packages/react/README.zh-CN.md) · [表单与浮层](../../packages/react/README.zh-CN.md#表单与浮层) |

- [检查接入结果](../../README.zh-CN.md#检查接入结果)：排查样式缺失、标签无法聚焦、输入状态不同步。
- [主题与材质](../../README.zh-CN.md#主题与材质)：设置深浅色，为整页、局部区域或单个组件选择材质。
- [Tailwind CSS 4](../../packages/tailwind/README.zh-CN.md#tailwind-css-4)：自行编译主题时，按框架配置扫描路径。
- [按使用场景选组件](../../README.zh-CN.md#组件)：从布局、表单、导航或数据展示找到对应指南。

## 规范

- [表单控件规范](architecture/form-control-contract.md)：状态模型、共享控件、框架绑定与 Field 组合。
- [浮层行为规范](architecture/overlay-contract.md)：定位运行时、顶层行为、关闭与焦点、菜单与 Select。
- [终端组合](architecture/terminal-composition.md)：Vue/React 示例、提示行、transcript、字体与验证边界。
- [共享材质与交互标准](architecture/material-standards.md)：实体、磨砂、极光玻璃的作用范围、嵌套和减少透明度行为。

架构与消费项目指南：

- [架构与包边界](../architecture/README.md)
- [组件成熟度矩阵](../architecture/component-contract-matrix.md)
- [材质标准](../architecture/material-standards.md)
- [框架对应](../architecture/framework-parity.md)
- [组件需求](../architecture/component-requests.md)
- [消费尺寸](../architecture/consumer-sizing.md)

## 包指南

- [Tokens](../../packages/tokens/README.zh-CN.md)
- [Tailwind](../../packages/tailwind/README.zh-CN.md)
- [Motion](../../packages/motion/README.zh-CN.md)
- [Overlay Runtime](../../packages/overlay-runtime/README.zh-CN.md)
- [Glass Runtime](../../packages/glass-runtime/README.zh-CN.md)
- [Giscus Theme](../../packages/giscus-theme/README.zh-CN.md)

## 升级

- [0.7.1 候选版本与滚动条迁移说明（英文，尚未发布）](../releases/releasing.md#release-candidate)
- [从 0.6.x 迁移到 0.7.0](releases/migration-0.7.0.md) · [发布记录（英文）](../releases/release-0.7.0.md)
- [0.6.1 补丁版本与发布记录（英文）](../releases/release-0.6.1.md)
- [迁移到 0.6.0（布局、动效与组件扩展）](releases/migration-0.6.0.md)
- [迁移到 0.5.0（三材质架构）](releases/migration-0.5.0.md)
- [从 0.3.0 迁移到 0.3.1 / 0.4.0](releases/migration-0.3.1.md)

## 维护

- [中文术语与用词](terminology.md)：专有名词、中文写法与禁用表达。
- 英文源文件先改，再同步中文译文与 `docs/translations.json` 登记的头信息哈希。
- 中文页只保留一种行文语言；代码、命令与标识符保持原样。
- 代理治理、源码规范、测试注册表、发布记录与 `.agents/notes/` 不提供中文对照。

相关规则见 [docs/AGENTS.md](../AGENTS.md#translations)。