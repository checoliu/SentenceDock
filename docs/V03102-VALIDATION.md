# V0.3.10.2 定向视觉与交互验收

## 基线与范围

- 当前模型：GPT-6.1 Terra。分支 `ui-hints-wip`，起始 HEAD `e5b2eaa7af33936485a324e4004b92a191d6d27e`。
- 起始工作区已包含未提交的词卡增量优化，包含 `WordPanel.tsx`、`word-card.css` 等；本轮在其上增量编辑，原有成果及截图保留。由于两轮修改涉及同一文件，且本轮依赖上轮组件，原验收时保留了未提交状态；用户随后明确授权将两轮有效修改作为一个提交。未推送或部署。
- 没有新增依赖。SD 图标、墨绿米白主题、字体家族、导航结构、词典、OCR/PiP 核心、Kokoro/ONNX、数据库结构保持原样。

## 设计规则的具体应用

只读查看了 GitHub 上的 [Refactoring UI](https://github.com/mikeoptimax/refactoring-ui/blob/main/SKILL.md)（边界、间距、层级、字重）、[UI Anti Slop](https://github.com/victorbenazzi/ui-anti-slop-codex/blob/main/SKILL.md)（嵌套卡片与截图验收）、[Apple Design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) 和 [Review Animations](https://github.com/emilkowalski/skills/blob/main/skills/review-animations/SKILL.md)（响应、连续性、减动）、[Microsoft Frontend Design Review](https://github.com/microsoft/skills/blob/main/.github/skills/frontend-design-review/SKILL.md)（状态、层级与键盘）。这些规则作为检查依据；没有执行安装脚本或引入其设计体系。用户锁定的配色与技术约束优先。

## 实际修改

- `src/word-card.css`：完整卡英文词头与中文义项计算字重分别由 600、550 改为 400；手动释义 400、小标题和口音标签 500、IPA 和例句 400，收藏按钮保留 600。迷你词头改为 Georgia 常规字形。长词形在卡片内部允许换行。
- 双口音按钮默认移除两块浅绿底，保持独立按钮、图标、IPA、播放逻辑、焦点与鼠标悬停背景。去掉完整卡页头内边界、例句/更多学习之间的装饰线、迷你卡操作分隔线与词组列表行线；保留浮层外轮廓、固定收藏栏边界、输入框和控件状态。
- `src/experience.css`：去掉词库/复习空状态的白色虚线盒以及设置页下载说明的嵌套背景；保留下载说明、勾选和按钮。已收藏单词的装饰底线改为淡背景，阅读工具、词卡文字按钮和词库词条的悬停装饰线去除；真实资料链接及焦点轮廓未做全局去除。
- `src/components/LocalSpeechPreparation.tsx`：首次下载说明缩短，仍明确 Hugging Face、约 92.4 MB 模型、约 28 MB 运行文件、联网、文字不上传和缓存后的离线使用。现有准备、失败、重试、取消、授权和缓存机制未重写。
- `src/App.tsx`：压缩阅读、词卡、句子保存提示及已有短语提示，保留操作反馈与笔记保留信息。
- `src/components/WordPanel.tsx`：短视口底部提示不再被当作顶部障碍，避免将已经可见的单词向下滚动；顶部提示的既有避让保留。
- `tests/v037-accessibility.test.tsx` 新增底部提示不触发多余滚动的回归；新增 `scripts/check_v03102.mjs`、`scripts/check_v03102_visual.mjs`、`scripts/check_v03102_edges.mjs` 与本轮 JSON/截图。脚本使用独立 Chromium，仅访问项目 4186 本地服务，Playwright 路径可由 `SENTENCEDOCK_PLAYWRIGHT` 指定。

## 可复现问题与修复

1. **320/390px 保存提示遮挡标题。** 修改前：开始阅读后立即点词，提示与“阅读空间”文字相交；滚动后还会覆盖文章标题。提示移到移动端品牌栏的空余区域并精简文案，复测标题和长文章标题无交叠。短暂提示依旧有文本和状态语义。
2. **长词形撑宽词卡内部。** 修改前：320px 打开 `Antidisestablishmentarianism`，展开词形与编辑，滚动区 `scrollWidth=339px`、`clientWidth=290px`；定位到 `.word-forms dd` 不允许长词换行。局部换行后均为 290px，长释义可滚动到固定底栏上方，并在收藏/刷新后保留。
3. **200% 缩放下提示覆盖正文、面板侵入侧栏。** 修改前通过隔离 Chrome 原生缩放复现；短视口面板限制到阅读工作区，提示放在面板旁的空隙。复测 CSS 视口 720×456、DPR 2：迷你与完整卡左缘均在侧栏右侧；提示不与受测正文及面板相交，收藏栏在视口内。超短视口下完整卡需要内部滚动才能看到音标和释义。
4. **底部提示触发错误避让。** 单元回归先复现原逻辑调用滚动，再验证修复；顶部提示原有测试继续通过。

## 实际浏览器验收

- 独立临时 headless Chrome 156.0.8078.48，浏览器请求限制在已核实的 SentenceDock `127.0.0.1:4186`；未连接个人 Chrome，未下载模型。页面异常和阻止的外部请求均为 0。
- 阅读、字幕摘录、字幕采集、词库、复习、设置已截取并检查；320 / 390 / 768 / 1100 / 1440px 无页面横向溢出。320 / 390 触屏样本选词可见、关闭后返回原滚动位置；快速切词、Escape、展开及键盘焦点交接通过。
- 200% 使用一次性隔离 Profile 的真实浏览器缩放；迷你卡、完整卡、底栏与侧栏位置已检查。词卡内长内容可滚动，不能把该结果视为覆盖所有字号/窗口组合。
- 已收藏、未收藏、真实中文义项、双 IPA 及口音按钮、默认展开例句、真实词组/派生分类、未授权下载说明及保存 Toast 已在真实页面检查。保存/编辑/刷新使用临时测试数据，没有操作用户数据库。
- 受控 Canvas → 实际 Tesseract → headless Document PiP 测试通过：点词、收藏同步、冻结/恢复、Escape、焦点、六种小窗尺寸、停止轨道及不支持降级；不等于可见 macOS PiP 长时间置顶或真实视频网站共享通过。

详细几何与请求结果：`V03102-browser-after.json`、`V03102-visual-after.json`、`V03102-edges.json`、`V03102-pip.json`。修改前测量为 `V03102-browser-before.json`、`V03102-visual-before.json`。

## 前后截图

位于 `docs/screenshots/v03102/`：

| 场景 | 修改前 | 修改后 |
| --- | --- | --- |
| 桌面完整卡 | `before/final-full-1440.png` | `after/final-full-1440.png` |
| 320px 简义与提示 | `before/visual-mini-320.png` | `after/visual-mini-320.png` |
| 词库空状态 | `before/page-library.png` | `after/page-library.png` |
| 设置下载说明 | `before/page-settings.png` | `after/page-settings.png` |
| 原生 200% 简义 | `before/final-zoom200.png` | `after/final-zoom200.png` |
| 原生 200% 完整卡 | — | `after/final-full-zoom200.png` |
| 长词和长义项 | — | `after/long-word-320.png`、`after/long-meaning-320.png` |

浏览器脚本还保存了其余要求视口、拓展学习、字幕和其他页面截图。

## 测试与剩余限制

- 最终顺序运行 `npm test`：88 个文件、651 项通过、0 项失败。新增 1 项真实滚动条件的单元回归；此前 650 项是上轮历史数字。
- 曾在并行运行浏览器时出现一次 `tests/v0310-pip.test.tsx` 的 Escape 测试失败；单文件 12/12 和结束并行浏览器后的全量测试均通过。当时没有定位其间歇性原因；后续确定性复现与修复见下方收尾记录。真实 headless PiP Escape 回归不代替长时间人工使用。
- 测试日志仍有 jsdom `Window.scrollTo()` 未实现提示；真实浏览器滚动/焦点已另行验证。
- `npm run build` 成功，内含应用与 speech 两套 TypeScript 检查；本地 OCR 和 speech 资源校验通过。`git diff --check` 通过。
- 本轮没有重新下载模型、进行实体听感或声学延迟测试；发音设置、引擎、缓存及既有测试保留，不能声称新的真人试听结果。没有在实体手机、VoiceOver 或可见 macOS 原生 PiP 中验收。

## 最终收尾（后续工作）

- **焦点边框**：隔离浏览器确认绿色线来自完整词卡的 `:focus-visible`，原计算值为 2px、`rgb(65,105,80)`、offset 2px。现保留 2px 清晰轮廓，颜色调整为 `rgb(103,134,115)`，offset 1px；真实鼠标点击时计算样式为 `outline-style: none`，键盘聚焦时明确显示。没有全局禁用焦点轮廓。
- **发音授权**：首次下载前仍直接显示联网、Hugging Face、约 92.4 MB 模型、约 28 MB 运行文件及文字不上传；授权与拒绝按钮保留，离线/浏览器清缓存后的限制可以展开。没有自动授权或改动下载/缓存机制。
- **Toast**：原生 200% 缩放的短提示从两行缩至一行（CSS 宽 78px）；320px 同样为一行。用实际已有的长反馈文本进行受控内容测试，三行自然换行、没有裁切且与词卡不重叠。
- **PiP Escape 竞态**：使用 MutationObserver 在 portal 节点首次插入后立即发送 Escape，旧 `useEffect` 监听注册时序稳定丢失事件；将焦点和监听安装改为 `useLayoutEffect` 后，该确定性回归通过，原有解绑逻辑保留。这证明一个能够产生此前症状的时序缺口，不能断言历史那一次失败只有这一种原因。PiP 单文件连续 5 轮、每轮 14 项通过；每轮包含 20 次打开/组合输入 Escape/关闭/焦点恢复/监听解绑，共 100 次测试会话。最终 headless Document PiP 实际浏览器回归通过。
- **最终测试**：`npm test` 88 个文件、654 项通过；`npm run build` 成功并包含两套 TypeScript 检查；`git diff --check` 通过。jsdom 仍有一条已知 `Window.scrollTo()` 未实现提示，真实浏览器的滚动和焦点另行通过。
- **最终截图**：`docs/screenshots/v03102-finish/before/` 与 `after/` 保存 320px、390px、1440px、原生 200% 完整卡及 200% 简义；`after/full-pointer-1440.png` 展示鼠标状态。`V03102-finish-before.json`、`V03102-finish-after.json` 包含实际计算样式和行数，`V03102-finish-pip.json` 为受控 OCR/PiP 回归。
- **环境与限制**：本轮开始时会话为 GPT-6.1 Sol，过程中系统切换为 GPT-6.1 Terra；未对个人 Chrome 进行操作。未重新下载语音模型或做真人试听；未在可见 macOS PiP、实体移动设备及 VoiceOver 中验收。200% 短视口的完整词卡仍需内部滚动。
