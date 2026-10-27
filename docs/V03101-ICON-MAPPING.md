# V0.3.10.1 图标映射与许可

## 实际依赖

经用户本轮明确同意，安装 `@hugeicons/react@1.1.10`、`@hugeicons/core-free-icons@4.3.5`，锁定版本，`--ignore-scripts`。npm 安装审计 0 vulnerabilities。没有执行第三方仓库安装器，没有 Pro、CDN 图标、Phosphor 或 Iconoir 依赖。

核对了[官方 React README](https://github.com/hugeicons/hugeicons/tree/main/packages/react)、[官方 Hugeicons SKILL](https://github.com/hugeicons/hugeicons/blob/main/skills/hugeicons/SKILL.md)、安装包 `package.json`、实际 `.d.ts` 导出及许可证。React peer 为 `>=16.0.0`，本项目 React 19.3.1 在类型、构建、实际浏览器与全部回归中验证。两个包 `sideEffects:false`，使用静态命名导入。

两个包均 MIT，Copyright (c) 2025 Hugeicons。许可全文保留：

- [React MIT](../public/licenses/hugeicons-react-MIT.txt)
- [Core Free Icons MIT](../public/licenses/hugeicons-core-free-icons-MIT.txt)

生产构建将声明复制到 `/licenses/`，设置「资料与来源」可访问。没有改变应用或 CC BY-SA 词库的许可证。

## 实际映射（23 个）

全部来自 Hugeicons Free **Stroke Rounded**。保留现有 `Icon({name,size,style})` API，新增可选 className；统一 24px viewBox、currentColor、1.6 stroke、aria-hidden、不可聚焦 SVG。按钮可访问名称仍由外层按钮提供。

| Icon name | 真实导出 | 用途 |
| --- | --- | --- |
| screen | ComputerIcon | 字幕捕获导航 |
| volume | VolumeHighIcon | 美音、英音、句子朗读 |
| book | BookOpen01Icon | 阅读、单词学习、句子本 |
| layers | Layers01Icon | 词库 |
| repeat | RepeatIcon | 复习、恢复 |
| settings | Settings03Icon | 设置 |
| arrow | ArrowRight02Icon | 跳转、编辑词卡、外部查询 |
| plus | Add01Icon | 新材料、收藏 |
| check | Tick02Icon | 已收藏、真实就绪 |
| close | Cancel01Icon | 关闭、取消 |
| down | ArrowDown01Icon | 收起、折叠摘要 |
| up | ArrowUp01Icon | 展开 |
| search | Search01Icon | 词库搜索 |
| trash | Delete02Icon | 删除 |
| download | Download01Icon | JSON 导出 |
| upload | Upload01Icon | JSON 导入 |
| lock | LockKeyIcon | 权限说明 |
| leaf | Leaf01Icon | 保留既有语义别名 |
| edit | Edit02Icon | 校正、编辑 |
| info | InformationCircleIcon | 说明、资料来源 |
| grip | DragDropVerticalIcon | 拖动 |
| star | StarIcon | 收藏状态 |
| clock | Clock01Icon | 历史、时间 |

`DisclosureSummary` 使用原生 summary 保留 Enter/Space、Tab 及读屏 disclosure 语义，隐藏系统旧三角，显示统一 SVG chevron。不是自制按钮模拟 details。全站 13 个使用折叠摘要的页面/组件接入，包括捕获、PiP 词卡、设置及独立验收页。外链的装饰箭头也通过共享 Icon。

## 备选与排除

- Phosphor：核实官方 MIT，未使用；当前所需图标没有缺口。
- Iconoir：核实官方 MIT，未使用；没有引入第二或第三套图标风格。
- 锁定 SD 品牌 PNG/favicons **不属于 UI 图标库**，未替换、重绘或换色。
- 原生 select、checkbox、progress 继续使用浏览器可访问控件；没有为统一图标重写其行为。
- OCR 识别框角标是选区几何，不是装饰图标，未改动。音频 spinner 是既有 CSS 状态指示，不是字符图标。
- 数学乘号、OCR 差异里的文本箭头是数据标记，不冒充按钮图标。

没有保留旧手绘 UI SVG 或字符三角作为 fallback；未知 Icon name 维持原有 book fallback。项目中只有 DisclosureSummary 输出原生 summary；所有 UI SVG 由官方组件渲染。

## 包体证据

安装包 unpacked size：React 35,899 bytes，Core 80,424,685 bytes。这是本地开发安装量，**不是网页下载量**。最终全体构建 JS/CSS（含原有 Worker 与实验页）的前后 gzip 及原始字节见 [浏览器报告](V03101-browser.json) 与 [基线](V03101-before.json)；验收报告列出总增量。没有将完整 80MB 包、模型或 node_modules 提交进 Git。命名导入 tree-shaking 后共享图标 chunk 约 15.7kB / gzip 5.1kB。
