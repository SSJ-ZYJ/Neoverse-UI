# 消费项目组件尺寸

Status: adopted

组件默认尺寸必须在浏览器通常的 16px 根字号下可读。此前 Button/Action 默认只有 32px 高、12.48px 字号，导航/分段控件只有 24px 高、11.2px 字号；Playground 外层使用 17–20px 根字号放大了预览，使实际接入项目显得更小。

现在共享 Tokens 定义以下基线，Vue、React 和预编译消费者 CSS 使用同一组值：

| 组件 | 高度 | 字号 |
| --- | --- | --- |
| Button、Action、Popover 和 DropdownMenu 触发按钮 sm / md / lg | 28 / 36 / 44px | 14 / 14 / 16px |
| IconButton sm / md / lg | 28 / 36 / 44px | 图标 16 / 16 / 20px |
| 文字按钮左右留白 sm / md / lg | 各 8 / 12 / 16px | — |
| NavigationItem sm / md | 32px | 14px |
| NavigationItem lg | 40px | 16px |
| SegmentedControl 选项 | 32px | 14px |
| Input / Select | 最小 40px | 14px |
| Breadcrumb | 24px（20px 行高 + 2px 链接底板内距） | 16px（Body md，常规字重） |
| Badge sm / md / lg | 随原有行高和内边距计算 | 13 / 14 / 16px |
| Avatar sm / md / lg | 32 / 40 / 48px | 文字占位 12 / 14 / 14px |

同一档位的文字按钮与链接按钮在相同文案下等宽等高，切换材质不改变尺寸。图标按钮保持正方形。

`UiAvatar` 的照片和占位内容共用同一块区域。图片加载期间、加载失败或禁用脚本时，首字母或图标始终在头像内居中。启用脚本且图片加载成功后，照片填满头像，隐藏占位内容。

折叠的 `UiSidebar` 中，`UiNavigationItem` 启用 `compact` 后默认是居中的正方形。同时启用 `stretch` 时，链接铺满可用列宽，宽度不小于同档正方形。图标保持居中，整行都能点击，选中底板与链接边界对齐。

徽章三档统一使用 `--neoverse-badge-font-family` 与 `--neoverse-badge-font-weight`，分别映射共享 Label 字体族和字重。字号随尺寸递增，行高与内边距保持原有尺寸；消费项目可通过同一组徽章 Token 调整三档字体和字重。

徽章按字体的大写字母高度和字母基线居中，不按页面语言切换偏移。外框仍由原行高和内边距决定。不支持 `text-box` 的浏览器按行框居中。使用特殊字体时，可通过 `--neoverse-badge-label-optical-offset` 微调文字，正值向下，负值向上。

这些值由 `rem` 计算，会随用户字体设置变化，不需要消费项目设置更大的 `html` 字号或逐个覆盖 `.ui-*`。小型状态标签、辅助说明仍使用较小的语义字号。Playground shell 与 `/frame` 都使用普通根字号。

SegmentedControl 的选项按内容宽度排列。SSR 首帧的选中背景直接占据选中项所在的 Grid 列，不用等宽估算；Vue 与 React 水合测量后使用整行坐标和真实按钮尺寸，保留后续选择切换的滑动过渡。消费项目不需要隐藏控件、固定选项宽度或覆盖私有滑块样式。

Dock 尾部的嵌入式语言切换保持 0.2.0 的独立几何：外层高 30px、选项高 24px、字号
11.2px、左右留白 6px，桌面最小宽度 32px；紧凑模式按内容宽度排布。
尾部分组背景到首尾选项的左右留白复用独立分段控件的 inset 与边界之和，默认各 5px；
该间距由 `--neoverse-control-surface-trailing-padding-inline` 统一控制，不改变上下留白。
`lg` 档保留语言字号的 0.9 补偿。默认 `inline` 布局的 Dock 通过独立的
`--neoverse-dock-scale-md` / `--neoverse-dock-scale-lg` 将整体缩放设为 1.1 / 1.3；
外壳、图标、间距及语言控件一起放大，导航文字另用
`--neoverse-dock-navigation-type-factor: 0.95` 收敛字号，通用 ControlSurface 为 1.08 / 1.18。
在 16px 根字号下，md 导航项实际高约 35.2px，文字约 14.6px。
嵌入项不随独立分段控件的 32px / 14px 基线放大，背景和交互继续使用共享玻璃材质。

页面可在 SSR 首帧用 `--dock-height: var(--neoverse-dock-inline-height-md)` 为
`scale="md"` 的 `inline` Dock 预留空间。`scale="lg"` 或省略 `scale` 时使用
`--neoverse-dock-inline-height-lg`。两档均已计入整体缩放，随根字号变化；
16px 根字号下分别约为 50.4px 和 59.2px。请在 Dock 外部使用，不要再乘缩放因子。

这两个值适用于保留标准上下各 1px 边框（包括透明边框）的 Solid、Frosted 和 Glass 外壳，
普通、`compact` 及带尾部语言切换的布局均适用。浏览器对边框的像素取整可能造成细微差异。
`surface="none"`、自定义边框或内距以及 `stacked` 布局不适用。
固定定位、断点、安全区和页脚间距由页面另行处理。

`UiDock` 的 `layout="stacked"` 在两档 `scale` 下均按原始尺寸排版。根字号为 16px 时，
导航项的首选宽度为 76px，最小高度为 48px，图标为 20px，文字为 13px，图文间距为 2px。
外壳内边距为 5px，带 1px 边框的单行底栏高 60px。文字换行时各项一起增高。
给外壳设置宽度即可等分可用空间。入口数量可变时，可用 `--neoverse-dock-stacked-item-width`
为新增入口预留宽度。底部安全区和正文留白由页面布局管理。

## 圆角几何

嵌套可见表面使用几何同心半径：内半径等于外半径减去可见边界与实际内缩，最小为零。连续曲率圆角下，ControlSurface 的 16px 外半径减去 1px 边界和 4px 内缩后，内半径为 11px。无边框的菜单和 Disclosure 只减去 4px 内缩，内半径为 12px。圆角矩形 Dock 在 `stacked` 布局下从 24px 外半径减去 5px 内缩和 1px 边界，内半径为 18px。独立紧凑控件使用 `--neoverse-radius-control-compact`。默认值、回退与 `radius` 选项见[连续曲率圆角](../zh-CN/architecture/material-standards.md#连续曲率圆角)。

根字号为 16px 时，Disclosure 的单行摘要高 32px，收起后整体高 40px。独立摘要使用 14px 标签字号，正文中的摘要使用 16px 标签字号。长摘要可换行，展开内容的首尾不叠加正文段落的外边距。

`inline` 布局的 Dock 导航项可见内缩为 6px，16px 外半径因此给出 9px 内半径。承载分段控件的 Dock 尾部托盘必须采用该分段控件的 `shape`：`pill` 托盘搭配 `pill` 选项与滑块，`rounded` 托盘搭配 `rounded` 内层，禁止圆角矩形托盘包住胶囊分段按钮。非分段的完整高度托盘仍按 Dock 轮廓使用 `9px / 11px`；嵌入式语言托盘是 pill 岛屿，不再使用 `9px / 8px` 的圆角矩形。分段控件自身的 pill 仍按外高与等距内缩自然得到同心内角，选中滑块属于该形状契约。

SegmentedControl 的 `shape` 同时决定外框、选项与滑块：`pill` 时三层都保持胶囊；`rounded` 时外框保持圆角矩形，内部按钮和滑块由同一外半径减边界与内缩推导。禁止圆角矩形外框搭配胶囊内部按钮/滑块，也禁止只覆写外框或只覆写内层圆角；浏览器测试会比较外壳、边界、内缩与滑块半径。

## 本地 file: 包同步

Bun 的 `file:` 依赖可能是旧构建产物的物理副本或硬链接。只构建 Neoverse-UI，再从消费项目的 `node_modules` 复制 CSS，不能保证获得最新组件。

在消费仓库运行共享入口：

```powershell
bun D:/SSJ/Projects/Neoverse-UI/scripts/sync/sync-consumer.ts --consumer .
```

脚本读取根与 `apps/*` / `packages/*` 的依赖，遵守根 `overrides`，按依赖顺序构建，同步并逐文件验证已安装的本地 UI 包及其嵌套副本。只更新生成的 `dist` 与包清单，不更改消费源码或锁文件。消费仓库应先安装依赖；发布包不走此本地入口。已完成构建时可传 `--skip-build`。

Neoverse-Slides 已接入 `bun run ui:sync`；门户的开发、构建、生成、类型检查和样式同步会先同步共享包，再复制预编译 CSS 到 `/vendor/neoverse-ui.css`。

### 同步后刷新开发服务器

同步会清理含旧 UI 预构建副本的 Vite 与 Nuxt 磁盘缓存，运行中的服务还持有内存模块。要让服务自动刷新，只在联调终端设置 `NEOVERSE_UI_ROOT` 指向 UI 仓库，按下例接入一种宿主，并在同步命令中加 `--notify`：

```powershell
$env:NEOVERSE_UI_ROOT = (Resolve-Path ../Neoverse-UI).Path
bun "$env:NEOVERSE_UI_ROOT/scripts/sync/sync-consumer.ts" --consumer . --notify
```

`--notify` 可与 `--skip-build` 组合。只有实际更新了文件，且整批副本校验和缓存清理都成功后，脚本才原子替换一次消费仓库的 `node_modules/.cache/neoverse-ui/sync.json`。`watchConsumerSync` 只监听这个标记所在的目录，按批次去重，不重放启动前的通知。没有本地 `file:` 依赖时不创建监听。删除旧的 `dist` 目录监听和重启防抖，避免复制中途重启。

两个示例中的消费根目录必须与 `--consumer` 一致。工作区子应用要改用仓库根目录。示例使用支持直接加载 TypeScript 的 Node.js 22.18+，只在开发服务器配置中动态导入脚本，不要在客户端或 SSR 应用代码中导入。使用 registry 包或生产构建时不设置联调变量。

**Nuxt**：在 `nuxt.config.ts` 的 `modules` 中注册一个本地模块。硬重启同时释放 SSR、客户端和样式模块；不需要再注册 Vite 监听。

```ts
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export default defineNuxtConfig({
  modules: [
    async (_options, nuxt) => {
      const ui = process.env.NEOVERSE_UI_ROOT;
      if (!nuxt.options.dev || !ui) return;
      const entry = resolve(ui, 'scripts/sync/consumer-signal.ts');
      const { watchConsumerSync } = await import(pathToFileURL(entry).href);
      const stop = watchConsumerSync(nuxt.options.rootDir, () => {
        void nuxt.callHook('restart', { hard: true });
      });
      nuxt.hook('close', stop);
    },
  ],
});
```

**独立 Vite**：在 `vite.config.ts` 开发分支中让 Vite 管理 UI 的 SSR 模块，避免 Node.js 的外部模块缓存跨重启保留。重新优化客户端依赖并刷新浏览器；关闭或重启时释放监听。

```ts
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ command, isPreview }) => {
  const ui = process.env.NEOVERSE_UI_ROOT;
  if (command !== 'serve' || isPreview || !ui) return {};
  let stop: (() => void) | undefined;
  return {
    ssr: { noExternal: [/^@neoverse-ui\//] },
    plugins: [{
      name: 'neoverse-ui-local-sync',
      async configureServer(server) {
        const entry = resolve(ui, 'scripts/sync/consumer-signal.ts');
        const { watchConsumerSync } = await import(pathToFileURL(entry).href);
        stop = watchConsumerSync(server.config.root, () => {
          void server.restart(true).then(() => server.ws.send({ type: 'full-reload' }));
        });
      },
      closeBundle() {
        stop?.();
      },
    }],
  };
});
```

若宿主另行复制 CSS 到静态目录，先在回调中完成该步骤再重启。未接入通知时，同步后手动重启开发服务器。发布包升级后使用更新的锁文件启动 Vite。

## 消费端边界检查

将 `@neoverse-ui/tailwind` 作为直接依赖，在消费项目根目录执行 `bun run neoverse-ui-boundary`。命令随锁文件安装，无需检出 UI 仓库。在 UI 仓库调试规则时执行 `bun run check:ui-boundary --consumer ../Neoverse`。默认扫描 `app`，没有该目录时扫描 `src`；可用 `--source` 指定源码目录。检查结果包含文件、行号和规则名，覆盖已移除的接口、材质实现细节、自定义模糊、骨架样式及控件内部覆盖。

命令从消费项目解析 `@neoverse-ui/tailwind/index.css`，使用该项目的 Nuxt 生产 PostCSS 插件顺序检查 Disclosure 正向特性查询。非 Nuxt 项目需安装 PostCSS 和 Autoprefixer。`--css` 可选择待验收的构建产物；`--source-only` 仅检查源码，不验证样式。路径均相对于消费项目。

## 验证

- `packages/tokens/src/index.test.ts` 断言尺寸基线 Token 的取值。
- `scripts/dev/tailwind-cli.test.ts` 验证预编译消费 CSS 使用同一组尺寸。
- `bun run test:consumer-sync` 覆盖旧 CSS、嵌套副本、硬链接、根 overrides、缓存失效、整批成功通知、无变更与失败时静默，以及服务关闭后不再通知。
- Neoverse-Slides 的 `bun run test:ui-size` 检查真实 `/slides` 页面在桌面/手机、深浅主题下的导航、按钮、输入框、选择框尺寸和横向溢出。

历史依赖审计与逐次尺寸验证记录见[消费项目依赖审计与尺寸验证](../../.agents/notes/archives/consumer-dependency-audit-2026-10-25.md)。当前发布基线见 [0.6.0 发布记录](../releases/release-0.6.0.md)。

尺寸几何由 `tests/e2e/accessibility/layout.spec.ts` 在真实浏览器中断言：28 / 36 / 44px 按钮与圆形控件、40px 输入框、13 / 14 / 16px 徽标字号、24px 最小点击区，以及各模块不被隐式放大。几何规则同时由 Token 单测、消费 CSS 测试和真实消费项目检查承担；`tests/e2e/playground/playground.spec.ts` 覆盖响应式横向溢出。

圆角同心由 `tests/e2e/components/surfaces.spec.ts` 在真实浏览器中测量外壳与内层的边界框和计算圆角，覆盖 ControlSurface、Tabs、Disclosure、rounded SegmentedControl、Dock 导航项与 Dock 尾部托盘；Token 单测锁定每层公式，SegmentedControl 浏览器测试比较外壳、边界、内缩与滑块圆角。
