# SentenceDock V0.3.21 阅读语境词义与发音匹配

2026-11-06。实际基线 `d2757ecbc475966518832693171d7774048339fe`，分支 `ui-hints-wip`，开始时工作区干净。

## 语境链路与问题

文章阅读的 `Reader`、字幕历史的 `SentenceHistory`、实时字幕和 PiP 的 `SubtitleSentence` 均传入目标词和 `Selection.sentence`。完整卡和迷你卡都用 `buildWordPresentation`。PiP 通过同一迷你卡显示，保存时沿用现有收藏接口。原来的词形索引仍负责识别来源声明的词形，点词及句子来源继续保留在收藏中。

原有词性候选可依据相邻主语或情态动词调整排序。完整卡曾用这个候选词性筛选 IPA，迷你卡未采用相同的筛选。同一词性里的不同读音仍取第一个候选，所以 `lead` 的引导义可能显示金属加工动词的 `/lɛd/`，`read` 的过去分词可能显示原形音标。另一些词可分辨词性，但仅靠词性无法确定是“礼物”还是“现在”，也无法确定 `wind` 是上发条还是吹气。

## 实现

- 沿用现有投影、来源身份、词形和受限义项处理。仅有非空原句和扩展资料时调用新匹配。普通查询直接沿用旧路径。查询缓存继续以词与原句分别键入，语境选择只在展示时计算。
- 三类可复用结构分别识别明确人称主语加情态动词、限定词加名词槽位，以及含 `already / just / never / ever` 的完成式。它们只提供词性或词形证据。完成式还要求已核实词形或来源原文的分词关系。历史 `past` 标签本身不会被视为语法时态。
- 7 条审定搭配绑定到真实来源记录，覆盖引导与金属 `lead`、空气与上发条 `wind`、生日礼物 `present`、河岸与存款 `bank`。只有来源身份、词性、句式和相关读音证据满足条件才提升义项。提升前后的源记录和未决关联一致，其他合法义项继续可查。
- IPA 采用原始转写，来源已明确为美式或英式才进对应栏。同一词性下仍有多套相关读音时保留候选，完整卡和迷你卡使用同一结果。全大写、同一句重复目标词和复合词局部匹配采取保守处理。
- 阅读迷你卡可直接显示已核实的语境 IPA。PiP 的发音展开区与完整卡复用同一组件。自动收藏等待词义与扩展资料完成或明确失败，避免先保存过渡阶段的默认义。用户手写释义优先。
- 字典 IPA 按原句证据展示。单词试听继续由现有 Kokoro 流程独立生成，卡内提示两者的区别。本次验收覆盖 IPA 文字和源记录关联，未用模型试听来认证同形异音。

[来源绑定与匹配规则](../src/contextual-bindings.json) · [语境投影实现](../src/contextual-match.ts)

## 固定样本与结果

40 条原句由开发者编写。覆盖指定的 17 个基础词，以及 `recorded`、`closed`、`led` 等词形。样本保留实际词形、期望词性、中文证据、适用 IPA 及来源标识。部分句子仅足以确定词性与读音，例如 `The record is incomplete.`，不要求识别记录的具体类型。10 条样本允许保留候选，另 1 条检查来源缺口。依据项目已打包的 Wiktionary、Simple Wiktionary、COW/PWN3 及原有来源声明。样本为开发验收集，未进行独立语言学评审。

| 指标 | 修改前 | 修改后 |
|---|---:|---:|
| 要求匹配的 29 条，指定字段全部正确 | 18/29（62.1%） | 29/29（100%） |
| 允许保留候选的 10 条，合理保留 | 10/10 | 10/10 |
| 40 条中的错误匹配 | 12/40 | 0/40 |
| 40 条中的正确保留证据缺口 | 0/40 | 1/40 |

四类结果各自计数。匹配项检查首组词性、已注明的义项和已注明的 IPA。允许保留候选的样本考查是否做了未获证实的唯一选择，默认排序不当作已经确定原句义项。证据缺口单独记录。上述 100% 只适用于这 29 条。

基线错误包括 `lead` 引导义、金属义和引导义缺地区证据三例，另有生日礼物 `present`、过去分词 `read`、时钟 `wind`、居住义 `live`、名词 `use`、存款 `bank` 以及三条变形词。补核 `recorded` 时录入了来源本来就存在的两种转写，基线仍因词性错误计为错误。专项初跑 26 项失败、9 项通过，其中一部分断言验证本轮新增的读音确认状态。40 条的独立前后计分见下列记录。

[样本及来源](v0321/cases.json) · [修改前逐例结果](v0321/before-context.json) · [修改后逐例结果](v0321/after-context.json)

| 例子 | 语境结果 |
|---|---|
| She will lead the visitors to the gallery. | 引导义，`/ˈliːd/` 标作未标英美 |
| The counterweight is made of lead. | 名词“铅”，原来源的美英 `/lɛd/` |
| We will record the interview tomorrow. | 动词“记录”，美 `/ɹɪˈkɔɹd/`、英 `/ɹɪˈkɔːd/` |
| They will present the results on Monday. | 动词“展示”，已获来源支持的后重音 |
| We have already read the report. | 过去分词，原来源的美英 `/ɹɛd/` |
| I will read the report tonight. | 原形，美 `/ɹid/`、英 `/ɹiːd/` |
| She will wind the old clock. | “上发条”提升，`/waɪnd/` 标作未标英美 |
| They read the report. | 原句读音待确认，保留原形及过去式读音候选 |

## 查询与学习数据保护

以实际 HEAD 冻结 500 词和历史 10,888 词全量验收表，并纳入目标与保护词，去重后共 10,891 次查询。前后快照 SHA-256 完全一致。无上下文的默认首义、全部展示层、原始查询、扩展词库、来源记录、语义关联、IPA 及手动释义样本均为零差异。既有 `she/him/whom/beside/English/American/hold/preserve/of/the` 规则继续参与回归。

数据库和备份结构沿用既有实现。浏览器验收在临时独立上下文写入一条实际 OCR 字幕产生的词卡，验证收藏和原句在刷新后保留。自动测试覆盖既有收藏、复习、导入导出、OCR、PiP 和发音流程。

[无上下文快照对照](v0321/defaults.json)

## 隔离 Chromium

Chrome 156.0.8078.48。两份本地构建在 320、390、768、1100、1440px 各走一次阅读迷你卡和完整卡。实际 200% 缩放采用独立临时配置，CSS 宽 720、DPR 2。各项无横向溢出。通过生产字幕入口读取原创 Canvas 流，实际运行本地 OCR，从原生 Document PiP 点词，再从字幕摘录点同一个词。两个入口均由旧的原形读音改为过去分词读音。关闭 PiP 并停止共享后，收藏刷新可见，原句为 `We have already read the report.`。最终浏览器脚本报告 0 页面错误和 0 外部请求。

首次验收脚本的测试画面初始化误在 PiP 空白文档运行，修正后对前后两个构建完整复测。受控测试覆盖实际本地 OCR 和原生 PiP DOM，实体屏幕共享授权、窗口置顶观感和人耳试听不在此次测试范围。

| 真实截图 | 修改前 | 修改后 |
|---|---|---|
| 阅读迷你卡 390px | [前](screenshots/v0321/before-mini-390.png) | [后](screenshots/v0321/after-mini-390.png) |
| 完整词卡 390px | [前](screenshots/v0321/before-full-390.png) | [后](screenshots/v0321/after-full-390.png) |
| 不明确的 read | [前](screenshots/v0321/before-uncertain-390.png) | [后](screenshots/v0321/after-uncertain-390.png) |
| 200% 缩放 | [前](screenshots/v0321/before-zoom200.png) | [后](screenshots/v0321/after-zoom200.png) |
| 原生 PiP 字幕查词 | [前](screenshots/v0321/before-pip-subtitle.png) | [后](screenshots/v0321/after-pip-subtitle.png) |
| 字幕摘录词卡 | [前](screenshots/v0321/before-subtitle.png) | [后](screenshots/v0321/after-subtitle.png) |

[逐视口与持久化结果](v0321/browser.json)

## 性能及测试

相同本地静态服务、Chrome 和 10 个样本，按模式和版本串行执行。冷查询每版每模式 10 个独立上下文，热查询各 50 次，存活堆为最后一个上下文完成 10 词查询并主动 GC 后的 JS 堆。冷查询保留 OS 缓存。p95 样本量为 10 时等于该批最大值。

| 模式 | 冷 p95 前 → 后 | 热 p95 前 → 后 | GC 后 JS 堆前 → 后 |
|---|---:|---:|---:|
| 有原句 | 78.86 → 84.85 ms | 3.35 → 3.51 ms | 19.65 → 19.77 MiB |
| 无原句 | 82.91 → 82.39 ms | 3.28 → 3.21 ms | 19.64 → 19.67 MiB |

有原句的这批冷查询最大值增加 5.99 ms，热查询 p95 增加约 0.17 ms。各批观察到的 ≥50 ms 主线程长任务为 0。未将小样本波动解释为统计显著变化。

- `npm test` 通过 124 个文件、1075 项测试，0 失败。新增 40 项专项。jsdom 仍输出已有的 `Window.scrollTo` 非失败提示。
- `npm run typecheck` 两个 TypeScript 配置通过。
- `npm run build -- --outDir .test-tools/v0321/after-dist` 通过，产物用于独立验收。
- `git diff --check` 在提交前检查含新增工件的完整差异。

[性能原始数据](v0321/performance.json)

## 剩余问题与改动范围

引导义 `lead` 在本项目当前证据中只有可绑定的未标地区 IPA。浏览器词卡保留该转写，美音和英音栏分别标出缺少语境音标。复杂句法、罕见搭配、同句多次出现目标词及缺乏时态证据的 `They read the report.` 仍保留候选。普通过去式或省略限定线索的完成式也可能落到未确定状态。孤立单词试听的人耳同形异音仍需实际试听核对。

- `src/contextual-match.ts`、`src/contextual-bindings.json`、`src/word-presentation.ts` 实施来源绑定、语法判断和排序投影。
- `src/components/AccentPronunciation.tsx`、`src/components/MiniWordCard.tsx`、`src/components/WordEditor.tsx` 接入一致的读音、词义及自动收藏状态。
- `package.json`、`package-lock.json`、`src/App.tsx` 更新版本号。依赖版本沿用现有锁定。
- `tests/v0321-context.test.js` 与 `tests/fixtures/v0321-context.json.gz` 保存固定来源回归。
- `scripts/audit_v0321_{context,defaults}.mjs` 与 `scripts/check_v0321_{browser,performance}.mjs` 执行查询和验收。
- `docs/v0321/` 和 `docs/screenshots/v0321/` 保存可复核结果。

来源摘录继续遵守原作者署名和适用的许可。English Wiktionary / Kaikki 为 CC BY-SA 4.0，Simple Wiktionary 沿用本项目原声明，中文投影涉及 COW/PWN3 及 CC BY-SA 编译资料。原始资料、许可、IPA、Kokoro 模型、声线及学习数据均沿用现有文件。数据来源见 [既有 NOTICE](../public/dictionary/NOTICE.md) 和 [原来源记录](v0314/SOURCES.md)。
