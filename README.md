# BetterMe UI Library · 0.1.0-alpha.1

独立组件库的公开版本化源码 alpha.1（[GitHub 源码](https://github.com/nanfengovo/better-me-ui)），基于已验证的 alpha.0 源码与 CI 基线 `3b0e99a6eed2ee98ebbbeee860dc4ab332b0dcf6`。**尚未发布到 npm；BetterMe 主工程仍固定使用 alpha.0，本版 AnimatedMetric 未接入主工程。** `private: true` 是防止误发布的门禁。保留可信 Radio 原语、安全四主题与受控 React Radio；本次新增只读 AnimatedMetric 原语，未迁移个人 Agent、记忆、简历、账号、日志、凭据或整套产品代码。

## 实际接口

- `TrustedRadioItem`：原宿主可信受控单项，保留原始键盘行为及 pending 焦点语义。
- `Radio`：React 19 受控单选卡片组；消费者持有唯一已接受的选择，回调只携带字符串或数字，不隐式调用工具。建议每个组选用同一类型的唯一 ID。
- `WORKSPACE_THEMES`、`parseWorkspaceTheme`：原四套主题（atelier/navy/plum/graphite）及固定颜色键校验；不执行任意 CSS。
- `radioThemeVariables`：安全 CSS variables 投影，放入**局部容器**，不更改应用根主题。
- `RADIO_MANIFEST` 或 `@better-me/ui/catalog.json`：原 Radio 语义元数据，保持入口兼容。
- `AnimatedMetric`、`MOTION_TOKENS`：受控数值、固定本地动效令牌、Intl 数字格式、无障碍接受值、Reduced Motion；不产生 Host/模型事件。新增 `ANIMATED_METRIC_MANIFEST` 或 `@better-me/ui/catalog/animated-metric.json` 语义清单与独立样式入口 `@better-me/ui/animated-metric.css`。元数据可供适配器检索但不会赋予执行权限。

```tsx
import { useState, type CSSProperties } from "react";
import { Radio, radioThemeVariables, type RadioValue } from "@better-me/ui";
import "@better-me/ui/styles.css";

export function Example() {
  const [value, setValue] = useState<RadioValue>("a");
  return (
    <section style={radioThemeVariables("graphite", "dark") as CSSProperties}>
      <Radio label="Pick one" options={["a", "b"]} value={value} onChange={setValue}/>
    </section>
  );
}
```

`examples/RadioStory.tsx` 与 `examples/AnimatedMetricStory.tsx` 是可运行的 React 受控 fixture，不是静态假图。AnimatedMetric 的使用、限制和本地候选验收记录见 [实现文档](docs/animated-metric.md)；当前源码发布状态以本页及实际 Git 提交为准。基础构建输出 ESM、声明文件、主题 JSON、语义清单和 CSS。依赖由 package.json 与 pnpm-lock.yaml 固定；本仓库不要求主应用或个人环境。

## 验证

使用 Node >=22.12（CI 固定 26.7.0）及 pnpm 11.9.0。首次检出用锁文件安装：

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm test
pnpm check:release
```

`pnpm test` 包含构建步骤。依赖已在本地 store 缓存时可添加 `--offline`；空缓存不能离线获取缺失包。`.github/workflows/ci.yml` 在 push/PR 上执行同一套验证，只读权限、不进行发布。远端 CI 是否绿以对应提交的实际运行结果为准。单元测试覆盖受控选中、真实 DOM 键盘和禁用选项、主题解析与对恶意颜色值的拒绝、静态元数据导出，以及数值动效的精确终值、区域格式、快速更新、Reduced Motion 和卸载清理。DOM fixture 不是完整视觉/浏览器/Sandbox 验收。

## 如何接回 BetterMe（待后续审阅）

1. 当前公开独立源码仓库；每次后续变更都审阅明确 diff 与发布清单。可生成版本化本地包归档，不改主开发树。
2. BetterMe 通过固定版本依赖替换对应 `TrustedRadioItem` 与主题来源，保持现有 renderer / QuickJS 校验 / 任务权限边界。
3. L1.5 和 Program UI 由宿主经既有真实 accepted projection 传入回调及状态。历史 artifact 锁定 catalog 版本。
4. A2UI、L2、MCP 独立适配和 QA 完成前在 manifest 诚实显示 unmapped。候选源不在运行中动态 import、不传 account 数据。
5. 仅在明确 GitHub target、visibility、branch、diff 授权后推送独立 checkout，再核对确切 CI；GitHub 发布不等于 npm 发布。

`src/catalog/provenance.json` 附精确本地输入/输出 SHA-256 与变更说明；不把未提交的工作树谎称为已发布 commit。

alpha.1 为公开源码版本，不是 npm 发布；不宣称新 AnimatedMetric 已接入 BetterMe。许可证见 LICENSE、NOTICE 与 licenses/shadcn-MIT.txt。
