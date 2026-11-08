# V0.3.37.2 首义根因与展示契约修复

基线`0cacc1bb4f04b9575bfac97d052d72665dc55f07`，ui-hints-wip，初始干净。本阶段不是全面语义通过；9条中文首义实际修复0、仍不适合9。修复的是所有入口把“词典常见义”与“已匹配本句义”明确分开，未以弃答率假称意义已正确。

## 实际9条与旧9交叉

严格从上一轮最终36条审核的firstMeaningFit=false读取，不凭汇总重建。完整原句、词面/lemma、首义/其他候选、词性、英文定义、sourceIdentity/record/synset、IPA及Kokoro静态参数推导见[NINE-SOURCE-AUDIT.json](v0337-2/NINE-SOURCE-AUDIT.json)与[AUDIT-NOTES](v0337-2/AUDIT-NOTES.md)。最新快照SHA f85938b1907b0b87c04214931ef884625a0ff49ae0e4783744b851eb617b4ec5。

|新ID|词面|原首义|主要问题|旧9关系|
|---|---|---|---|---|
|H02|run|奔跑；跑；跑步|C/G经营义候选存在，未绑定|旧15同义家族，不是同句|
|H04|learn|习得|C/G倒装的that从句未选得知|旧16变形/句子不同|
|H06|held|使保持某状态；保持；维持|C/F/G已有hold词形，抓持义未选|旧18同义家族|
|H07|led|发光二极管|D/F/G已知lead过去式但noun优先|新问题|
|H09|lead|领先|C/F/G金属义绑定只覆盖made of|旧05同义家族|
|H12|record|最高纪录|C/F/G纸面信息义在候选未前置|旧04仅同词，买record参考有歧义|
|H15|present|当今；现在；目前|C/F/G礼物绑定只覆盖birthday|旧10同义家族|
|H20|wind|卷绕；弯曲；盘绕|C/F/G动词已识别，但机械上弦义窄frame失配|旧07不同命令句|
|H22|closed|关；关着的；关闭的；闭合的|D/F/G完成态verb未优先|新问题|

A-H使用本轮定义；C/G全部9，D仅H07/H22。34条目标候选、27条首义来源均逐一与实际snapshot.sourceRecords核对。没有证据把它们统称中文翻译错误、还原失败或source identity损坏。H12冻结参考missingChineseGloss=true未被篡改；实际来源存在中文记录，另作客观证据，不拿运行结果修gold。

## 最小修改

共享buildWordPresentation新增只读meaningContextNote：只有senseMatched才显示“首项已匹配本句”；单纯POS或IPA匹配仍是“词典常见义 · 当前句义尚未确定”。空或单词自身的独立查询不提示。完整卡、阅读mini、compact/PiP共用这一个派生值；不改任何义项、词性或语音选择。

没有删除合法候选，也没有将提示写入收藏释义/数据库。完整卡只有手动笔记而无词典候选时不贴词典标签；Mini已存手动内容优先。超过3000字符只停止推断，仍保留“当前句义尚未确定”，展示契约与推断预算分开。沿用原CSS，无新边框/主题/图标/依赖。

先写失败测试7/8，再修复。全量曾发现旧mini提示文案断言失败，保留旧正确断言、统一明确文字而非放宽测试。独立只读复核又发现manual-only/超长句两个P2，各先红后绿。最终新10项范围回归及全量1226项通过。

## 安全与质量边界

60条旧36+旧24实际模型前后对照：first、全部concept、contextMatch、routes、raw/details/source/link/IPA/manual完全相同，只有新增范围文字。中立扫描10890 raw、500固定/517历史/645投影全部一致，变化0；见[neutral-comparison](v0337-2/neutral-comparison.json)。用户学习数据、原始词库/IPA/来源、未决关联、Kokoro/缓存、OCR/PiP生命周期均未修改。

新独立76句已在语义规则修改前冻结，主实现尚未读取；SHA f4972bdb37ca001f8c2cad3ec03efaa65050a0d0dc0d4c427134a15c17b0bc11。构样助手暴露过少量旧输出片段，已记录限制；是独立开发构样，不是真人专家盲测。本阶段不借此调规则，V0338代码冻结后才解封。

## 实际浏览器及工程验收

临时独立Chrome156，仅本任务60797/60798回环origin，不接个人Profile、无公网。9条真实阅读mini/完整卡都显示相同未确认文字，实际音标与data-speech-mode保存在[scope-browser.json](v0337-2/scope-browser.json)；“实际路由”指参数/DOM证据，不冒充人耳认证。

[lead完整卡](v0337-2/screenshots/H09-full.png) · [mini](v0337-2/screenshots/H09-mini.png) · [320](v0337-2/screenshots/lead-320.png) · [390](v0337-2/screenshots/lead-390.png) · [768](v0337-2/screenshots/lead-768.png) · [1100](v0337-2/screenshots/lead-1100.png) · [1440](v0337-2/screenshots/lead-1440.png)。正确候选“铅”仍可在完整卡找到，mini当前未将它当作已确认语境义。没有通过隐藏词义制造通过。

最终全应用回归材料另存browser/flows/stability gzip报告：阅读、旧24语境、真实OCR、Document PiP、焦点/Escape、收藏刷新、复习、JSON无效文件拒绝及同库幂等合并读回、热离线、五宽度和200%缩放。44条既有PCM必须逐条与基线相同才提交。备份是同库合并，未清空任何数据后恢复；系统置顶/屏幕选择器/扬声器首声/真人听辨仍待人工。

全量1226/1226、137文件，TypeScript双配置、正式build、diff检查通过。已知jsdom scrollTo诊断非浏览器错误。测试脚本曾缺fixture元数据和漏等React渲染，已修复夹具/等待，应用断言未放宽。本阶段未宣称TTS提速或所有中文语义通过；V0338将测来源关联改进，V0339复测实际质量和性能。

修改：src/word-presentation.ts、WordEditor.tsx、MiniWordCard.tsx、App版本及package版本；新meaning-scope测试、实际上下文审计/截图脚本；本报告、证据及持续状态。未触及原始词典、学习schema、OCR、PiP底层、声线或模型。

本阶段承认语义选择改善0/9，只交付可靠状态区分与根因材料。下一阶段继续修复有证据的词形/句法/来源绑定，不把阶段提交等同全面语义验收。
