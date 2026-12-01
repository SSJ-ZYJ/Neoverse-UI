# 深色选中底板透光度修正（2026-12-01）

Status: historical
Date: 2026-12-01

## 问题

深色模式下导航项、Tabs、分页与分段控件的持久选中底板由 `--neoverse-effect-choice-selected-fill-dark` 以 92% 不透明合成，只透出 8% 背景。放到彩色或图像背景上时底板读成一块实心深色方块；同组的玻璃容器本身已有 20% 透明，两者不一致。

## 约束

`tests/e2e/components/segmented-control.spec.ts` 要求天蓝选中文字（`--neoverse-color-blue-300`）在纯白背景上仍保持 4.5:1。按该用例的 canvas 合成算法扫描：92% → 7.39:1，80% → 4.92:1，78% → 4.60:1，68% → 3.29:1。因此在不改文字色的前提下，透过率上限约 20%。选中文字必须与指示条同色（`navigation.spec.ts` 断言），所以不能把文字改为主文本色来换取更大透明度。

## 修改

`packages/tokens/src/semantic/control-effects.css` 的 rest / hover / press 三个深色填充统一由 92% 改为 80%，保留原有底色、渐变、背景模糊与减少透明度时的不透明回退。新增 token 契约测试锁定三者同一配比且落在 78–82% 区间；同步英文与中文材质标准及 changeset。

## 验证

- 彩色渐变背景下计算样式：`color(srgb 0.0767 0.1419 0.2298 / 0.8)`，文字仍为 `rgb(125, 211, 252)`，背景模糊 `blur(12px) saturate(1.32)`。
- 纯白背景下天蓝文字对比度 4.92:1（门槛 4.5:1）。
- `bun run check`：16 项中 15 项通过；唯一失败为并发改动 `tests/e2e/motion/motion.spec.ts` 超出 700 行预算，与本次改动无关。
- Playwright desktop 61/61 通过（segmented-control、navigation、materials）。
