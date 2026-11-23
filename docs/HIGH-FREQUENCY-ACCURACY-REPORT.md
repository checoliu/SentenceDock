# V0.4 高频英语释义准确性验收

基线为 `cf716fd794ee98ce2a9306776f8b307164632854`，分支 `ui-hints-wip`。保留了原有两项未跟踪上传资料。审查使用正式查询 API、冻结的 279 条案例和上轮队列。

## 确认的根因与修复

- 原句 `I realized that learning English could be interesting.` 在基线中显示动词「能；能够」。旧中文词库另有两条把 `could` 标成名词「可能性」的源记录，分别是结构化 `zh-could-en-noun-3OHGlmd8` 和旧 Kaikki 无 ID 记录。两条现按精确身份标为错置的用法资料，并保留原文和来源引用。现在两种词卡显示 `modal v.`，第一释义「可能会；可能」。
- 旧索引把 `cannot`、`can't`、`couldn't` 错当作 `could` 的候选原形。只在经核对的 `can` 词形家族限制方向。来源层保留原词典及合法 `can` 名词和实义动词。可见词义中，`could` 与否定缩约的原形或展开成分不再提供独立译义，避免学到「开除」「罐头」或无关肯定语义；`could` 的合法 `can` 关系标为「情态用法」。
- 情态语境规则只处理可核对的局部结构。礼貌请求显示「可以……吗？；能不能……？」；推测显示「可能会；可能」；明确条件句显示「（有条件的话）就能；可以」；过去能力保留「能；能够」。`can't` 和 `couldn't` 保持否定；`It couldn't be true.` 显示「不可能」。保守语境仍是候选，例句 `We could try again.` 无唯一义。 [Cambridge Grammar · Could](https://dictionary.cambridge.org/us/grammar/british-grammar/could%3A) · [Can, could or may](https://dictionary.cambridge.org/us/grammar/british-grammar/can-could-or-may)
- `used to` 按主语与后续动词原形区分过去状态和习惯，`I used to live here.` 显示「以前；过去曾经」。`be/get used to` 的明确动名词补语使用「习惯于；适应了」；原句普通 `used a hammer` 的「用；使用」保留。本轮未改动被动目的或 `used car` 的首义选择。 [Cambridge Grammar · Used to](https://dictionary.cambridge.org/us/grammar/british-grammar/used-to?q=used)

总计两项有范围的语境规则。使用已许可的 Wiktionary、固定本地词义和 Open English WordNet 记录，均保留可撤销的引用。Cambridge 仅用于核对语法。没有把商业词典内容打包。

## 覆盖率

| 固定范围 | 实查缺口 | 补齐 | 剩余 | 覆盖率（前 → 后） |
| --- | ---: | ---: | ---: | ---: |
| P0 前 3,000 词元 | 3 | 0 | 3 | 99.90% → 99.90% |
| P0+P1 前 10,000 词元 | 48 | 12 | 36 | 99.52% → 99.64% |
| P0+P1 已声明屈折词形，分母 5,221 | 138 | 51 | 87 | 97.36% → 98.33% |

63 个缺口入口新增 74 条有来源的译义，19 条为词元、55 条为屈折形。另加 11 条可追溯语法译义记录，合计 85 条；其中过去助动、否定推断和固定搭配只在适用结构下优选。每条补充记录保留词性、原定义或用法、原记录 ID、许可及派生或复核说明。词元示例 `ahem`「咳（清嗓声）」、`freshen`「使清新／变得清新」、`viva`「口试」。屈折形示例 `coined`「创造（新词或短语）」、`paychecks`「工资；薪水」。覆盖为固定全集加本轮缺口增量，未重新扫描全词库。

`ben`、`terry`、`beth` 仍待核。词频来源大小写混合，无足够证据将人名频次归给低频小写义。P1 未补词元还涉及 `toby`、`collins` 等同形专名和 `posse`、`combo` 等已有候选覆盖不了常见用法的情况。87 个屈折形未获本轮可安全发布的同词性译义，典型问题为原义缺失、搭配义被当成单词义或同形竞争。详见本地逐条证据和后续队列。

## 准确性与历史回归

66 条独立编写或用户提供的句子，判定依据为许可词典定义、语法资料和句子可读义。62 条 `CONFIRMED` 指参考读法有可核对证据，2 条 `PARTIALLY_VERIFIED`、2 条 `UNVERIFIED` 排除出准确性指标。标签和可接受/不合适译义在版本库固定，实际前后结果独立保存在本地。工作由开发者复核，未进行独立真人审校。

| 62 条已核对语境 | 修改前 | 修改后 |
| --- | ---: | ---: |
| 首项词性正确 | 49 | 57 |
| 首项中文合适 | 19 | 49 |
| 命中明确错误译义且无可接受译义 | 24 | 7 |
| 保留了可接受译义但夹带不合语境表达 | 2 | 2 |
| 尚未达到首项验收 | 43 | 13 |

未发现由正确变不正确的样本。未解决的典型问题有 `can the peaches` 的实义动词优选、`realized their dream` 的词性、唱片义 `record`、`present` 礼物义、`port` 港口和端口、`yield` 让行和产出、`spare` 抽空、`spring` 弹簧，以及 `book` 预订义中夹带其他义项。原始句子和实际结果在 `new-contexts.json`。

历史 279 条重新执行。4 条 `can` 只发生来源候选和关联变化，旧错误方向被移除，首义、词性和语境状态保持一致。其余 275 条对照一致。66 条新语境、279 条旧语境和 186 个缺口的地区 IPA 快照一致；186 个缺口保留原来源身份。原始词典、IPA 资产、Kokoro、G2P、OCR、PiP 和学习数据结构没有代码或数据差异。

## 正式验收与复现

- 隔离 Chromium 验收 320px、1100px，各 9 个语境的迷你卡和完整卡，共 36 张，零页面异常。英美音标分区均存在；可播放性与真人听感不在本轮验收范围。原句验证 `modal v.` 和「可能会」，常见义保留合法译义，错误的名词和继承义移至审校资料。验证本地反馈保存和收藏后重开。截图 `after-320-could.png`、`after-1100-could.png`。
- 定向测试 24 项通过。正式测试 166 个文件、1,630 项通过，TypeScript 两套配置、正式 Vite 构建和 `git diff --check` 均通过。构建保留原有大分块告警。

| 同环境配对 p95 | 冷查前 → 后 | 热查前 → 后 |
| --- | ---: | ---: |
| 上轮固定负载，无语境 | 69.29 → 66.68 ms | 2.22 → 2.34 ms |
| 上轮固定负载，有语境 | 71.45 → 64.20 ms | 2.64 → 2.42 ms |
| 受影响词负载，无语境 | 70.47 → 68.00 ms | 2.51 → 2.63 ms |
| 受影响词负载，有语境 | 80.12 → 69.18 ms | 3.33 → 3.05 ms |

固定负载 28 组，受影响负载 17 组（含 4 组对照）。每组用新查询实例测冷查，再取 5 次即时热查，两版本交替执行 3 轮并共用 OS 文件缓存。本次无语境热查 p95 增加约 0.12 ms；历史约 64 ms 的值仅作背景。没有以 p95 变化推断完整网页加载或设备性能。

主报告之外的逐条产物在 `artifacts/high-frequency-accuracy/`。其中 `pending-inspection.json` 记录 186 项原词性和原定义，`coverage.json` 记录实际覆盖，`new-contexts.json` 和 `history-279.json` 保存前后差异，`pending-reviewed.jsonl` 列出 123 个剩余入口及其证据。脚本使用上轮 `pending.jsonl`、固定语境和以下基线源码。

```sh
mkdir -p .test-tools/high-frequency-accuracy/baseline artifacts/high-frequency-accuracy
git archive cf716fd794ee98ce2a9306776f8b307164632854 src | tar -xf - -C .test-tools/high-frequency-accuracy/baseline
node scripts/check-high-frequency-accuracy.mjs
npm test
npm run build
git diff --check
```
