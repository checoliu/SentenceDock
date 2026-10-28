# 词卡参考设计补充：数据核查与实际验收

基线：`e5b2eaa7af33936485a324e4004b92a191d6d27e`，分支 `ui-hints-wip`。开始时工作区干净。本轮是既有 V0.3.10.1 词卡的增量改进；未新增依赖，未改全站主题、正式 SD 图标或词典数据。本轮未获新的提交指令，修改留在工作区，未提交、推送或部署。

## 先核查数据，再决定界面

运行 `python3 scripts/audit_wordcard_data.py`，逐个核验 manifest 中打包详情分片的 SHA-256，再统计非空原始字段。`forms.json.gz` 是逆向词形索引，只校验、不当作词条重复计数。

| 已有数据能力 | 含该字段的词头数 / 157,222 |
| --- | ---: |
| 词组与搭配 | 16,667 |
| EWN 派生关联 | 25,108 |
| 维基词典词源链接 | 6,496 |
| 词形变化 | 52,974 |
| 例句 | 26,931 |
| 带中文译文的例句 | 0 |

分母来自全部 manifest 词头分片，共 196,787 个词条记录；这是原始数据可用性统计，不是中文覆盖率、内容准确率或每词完整性保证。详细样本和来源见 `WORDCARD-REFINEMENT-DATA.json`。

- 词组来自已有 Simple Wiktionary / Open English WordNet；EWN 的 derivation 是词汇关联，不把它推断成单向派生规则。
- `related` 来自 Wiktionary 的 etymology_links，仅能展示“词源关联”。没有可靠的词根、前缀、后缀及解释字段，不提供虚假的“词根”标签。
- `preserve` 具有真实词组 `shooting preserve` 和 preservation / preservative / preserver 关联；`contemplative` 只有派生关联，不显示空的搭配标签；`extinct` 缺少上述三类数据，不从参考 App 抄入其搭配或词根。
- 例句译文的已有展示接口保留。有真实译文才显示；当前这些打包详情数据没有译文，不自动翻译。中文缺失（如本次 contemplative）明确说明可手动补充，不借用英文伪装中文。
- 未增加数据源、下载词库或修改授权文件。沿用既有 Simple Wiktionary 的 CC BY-SA 4.0、EWN 的 CC BY 4.0 与 WordNet 归属说明；折叠来源及设置入口保留。没有自动请求 Qwen/Ollama。

## 实际改动

1. **文章点词 → 简义速览。** 复用现有 MiniWordCard、词典查询缓存和收藏流程，最多展示两种词性、每种一条简义；已存的手动释义优先。正文不重复放进速览，不改变原句 ID、分词或选中逻辑。字幕、词库和复习仍保留原有完整词卡入口。
2. **速览 → 完整词卡。** 在同一个面板节点中展开，焦点落在面板；关闭返回原词。320/390px 下按实际面板位置精确避让被点单词，关闭恢复因避让产生的滚动。用户自行滚动后取消自动恢复，避免把阅读位置强拉回去。Escape、触屏、减动偏好及快速切词保留。
3. **完整词卡层级。** 保留突出标题、双口音与各自 IPA、默认展开的原句及可用译文、固定收藏/保存底栏。中文多义项只调整阅读密度，义项不删除；英文解释和额外例句折叠。没有恢复“选用”按钮，也没有加入重复编辑框或展开的长版权段落。
4. **真实拓展分类。** “更多学习”内有资料时才出现“词组搭配 / 派生词”轻量切换；仅一类时直接展示标题，无资料时隐藏。支持方向键、Home、End 和清晰键盘焦点。词源链接仍独立折叠为“词源关联”，其他词形、近反义词、语法功能保留。
5. **收藏竞态修复。** 快速收藏去重、失败可重试，旧请求结果不挂到新来源。保存尚未完成时暂时禁用展开，避免保存回写导致刚打开的编辑草稿被重挂载覆盖。
6. **200% 缩放修复。** 真实缩放检查发现矮视口可能挤没速览释义，仅剩标题和按钮；修正该局部布局。最终实际释义区高度 66 CSS px，两个操作按钮均可见。

## 浏览器实测

专用 Chrome 156.0.8078.48，无头 Playwright；每轮新建临时隔离上下文，只允许本任务服务 `http://127.0.0.1:4186`。原生 200% 缩放使用新建的一次性临时 Profile；不接管个人 Chrome。截图均为本地真实应用，不是设计稿。

| 验收 | 实测结果 |
| --- | --- |
| 1440 / 1100 / 768 / 390 / 320px | 简义及完整卡无水平溢出，操作按钮/完整卡底栏可见 |
| 390 / 320px 触屏避让 | 所点单词底部 489.05px，速览顶部 500.91px；关闭回到 scrollY 1712，两例误差均 0px |
| 原生 200% | 外窗1440、CSS视口720、DPR2；无水平溢出，释义66px，收藏及展开按钮可见 |
| 展开及查询复用 | 同一 aside 节点；展开无重复词典网络下载；键盘展开后面板持有焦点 |
| 快速操作 | 连续12次切词、Escape关闭、回到源词、分类键盘切换通过 |
| 手动内容与持久化 | 测试笔记“我的原始繁體筆記”原样保存并在刷新后恢复，没有擅自繁简转换 |
| 错误与缺失 | 保存拒绝可重试；无可靠中文时如实提示；只有一类拓展时无空标签 |
| 网络与异常 | 主词卡脚本及PiP脚本 pageerror 均0、外部请求均0，未请求Ollama |

脚本：`scripts/check_wordcard_refinement.mjs`。数据：`WORDCARD-REFINEMENT-browser.json`；200%单独复核：`WORDCARD-REFINEMENT-zoom.json`。

另复用既有 `scripts/check_v03101_pip.mjs`，仅增加可选输出路径以避免覆盖历史报告。实际执行受控 Canvas→真实 Tesseract→原生 headless Document PiP：点词、收藏同步、冻结/恢复、Tab/Shift+Tab、Escape、焦点返回、Worker崩溃恢复、停止共享轨道、API不支持降级通过。主页面五个页面×五个宽度共25个布局检查及6种PiP尺寸通过；减动模式记录 activeAnimations=0。报告：`WORDCARD-REFINEMENT-pip.json`。这不等于已验证可见 macOS 原生小窗的长时间置顶或实体屏幕共享选择器。

## 自动验证及范围保护

- `npm test`：88个文件，650项全部通过（本轮新增12项）。保留旧测试，只将文章流程断言加入显式展开步骤、适配新的英文解释折叠结构。
- `npm run build`：成功；其内部 `npm run typecheck`（应用与speech两个TS配置）成功。Tesseract7.0.0资源及eng校验通过，现有Kokoro声线及许可证资源准备通过。
- 测试环境出现一条 jsdom `Window.scrollTo()` 未实现提示；未造成失败。真实浏览器的避让和回滚已经独立验证，不以 jsdom 代替几何测量。
- 只读开发复核曾发现收藏中展开导致编辑草稿丢失的风险，已修复并加入回归测试；该复核是开发助手审查，不是独立真人验收。
- `WORDCARD-REFINEMENT-integrity.json` 对32个保护文件与基线做字节一致性检查：全站颜色CSS、SD PNG、AGENTS、依赖锁文件、词典查询、数据存储、OCR核心、TTS模型/播放器/缓存/自动准备等均未改动。
- 所有数据库操作仅发生在新建浏览器上下文/测试数据库；未清空或迁移个人学习数据库。

## 截图对照

以下均位于 `docs/screenshots/wordcard-refinement/`：

| 场景 | 改前 | 最终 |
| --- | --- | --- |
| 桌面点词 | 01-before-desktop.png | final-preview-1440.png |
| 完整卡/移动端 | 03-before-mobile.png | final-full-390.png、final-full-320.png |
| 拓展组织 | 02-before-extensions.png | final-phrases-1440.png、final-derived-1440.png |
| 触屏所点单词避让 | — | final-avoid-390.png、final-avoid-320.png |
| 仅有派生数据 | — | final-single-category.png |
| 原生200% | — | final-zoom200.png |

`04-before-dock.png` 是打开动画中的过渡帧，不作为有效视觉结论；`failure.png` 来自验收脚本调试，不代表最终状态。最终截图已经逐项查看；最终验收脚本再次通过。

## 修改文件

生产代码：`src/App.tsx`、`src/components/Reader.tsx`、`src/components/WordPanel.tsx`、`src/components/MiniWordCard.tsx`、`src/components/WordEditor.tsx`、`src/components/WordKnowledge.tsx`、`src/word-card.css`。

测试/工具：新增 `tests/wordcard-refinement.test.tsx`、`scripts/audit_wordcard_data.py`、`scripts/check_wordcard_refinement.mjs`；调整 `tests/ui.test.tsx`、`tests/full-word-card.test.jsx` 及 `scripts/check_v03101_pip.mjs` 输出位置配置。

文档/证据：本报告、`WORDCARD-REFINEMENT-*.json`、`docs/screenshots/wordcard-refinement/`。没有更改其他项目。

## 真实限制

- 缺少可验证词根解释和中文例句译文，未新增这些内容；部分词中文释义仍缺失，保留真实缺失状态与手动补充。
- 本轮不下载AI语音模型，不重新做声学延迟、人耳自然度或实体麦克风回环测试；保留现有TTS声线、播放/缓存逻辑及既有回归，不能把UI测试宣称为真实试听通过。
- 浏览器结果来自隔离桌面Chrome的移动视口/触屏模拟，不代表实体iPhone/Safari验收；系统可见PiP及真实视频共享仍需Mac Chrome人工复核。
