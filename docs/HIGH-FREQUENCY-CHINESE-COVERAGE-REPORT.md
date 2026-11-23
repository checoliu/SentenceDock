# 高频英文中文释义补全验收

基线 `36b7e46cf6d8fd24329b36bc025061715a3812d5`，分支 `ui-hints-wip`。本轮以补齐缺中文的高频查词入口为主，现代通用义、已有语境优选、其他词义分层沿用正式词典。中文覆盖按至少存在一条未隔离的汉字释义统计，不能据此推断整个词元的常见词性或全部细义都已覆盖。

## 频率口径与范围

- 词频采用 FrequencyWords English 2018 聚合字幕前 50,000 个 token 的次数，数据为 CC BY-SA 4.0，统计单位为语料词形出现次数。快照 SHA-256 为 `5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458`。项目使用聚合表和已有词典索引。[FrequencyWords 2018 English](https://github.com/hermitdave/FrequencyWords/tree/master/content/2018/en)
- 采用小写词典独立词头。只有唯一词元和词性且源表明确标注的纯屈折形才将次数并入词元。存在独立义的同形词或竞争词根保留独立或待核状态。大小写折叠的原始语料仍可能把 `Ben`、`Terry`、`Beth` 的人名使用计入同形词，不能据此提高稀义的首位优先度。
- P0 为第 1–3,000，P1 为第 3,001–10,000，P2 固定来源下有 13,541 个合格词元，末位第 23,541。第 23,542–30,000 共 6,459 个位置没有足够来源支撑。英文词元次数用于确定处理顺序。仅 COW 接入的同概念义保留上游 WordNet 历史标注次数。
- 复用上一轮 `word-coverage-after.tsv` 的 352,202 条直接查词结果。原统计保存后的 TSV SHA-256 为 `7a0f59c2eb660bba95985fe27db0eaada5a18cbb7a433c7c89b1987507e7380f`。本轮查询正式 P0/P1/P2 全样本和已声明词形，逐一回查新增词形，并在冻结基线中比较 279 条历史语境。未重复生成 12 GB 审计。

## 覆盖率与新增义项

| 范围 | 分母 | 有可用中文（前 → 后） | 缺可用中文（前 → 后） | 覆盖率（前 → 后） |
| --- | ---: | ---: | ---: | ---: |
| P0 前 3,000 词元 | 3,000 | 2,993 → 2,997 | 7 → 3 | 99.77% → 99.90% |
| P1 第 3,001–10,000 词元 | 7,000 | 6,855 → 6,955 | 145 → 45 | 97.93% → 99.36% |
| P0 + P1 前 10,000 词元 | 10,000 | 9,848 → 9,952 | 152 → 48 | 98.48% → 99.52% |
| P2 实际可比词元 | 13,541 | 11,823 → 11,853 | 1,718 → 1,688 | 87.31% → 87.53% |
| P0 屈折词形 | 2,019 | 1,955 → 1,988 | 64 → 31 | 96.83% → 98.46% |
| P1 屈折词形 | 3,202 | 3,094 → 3,095 | 108 → 107 | 96.63% → 96.66% |
| P2 屈折词形 | 1,192 | 1,071 → 1,126 | 121 → 66 | 89.85% → 94.46% |

正式 API 实际查验 29,954 个去重入口（23,541 词元、6,413 词形）。134 个词元和 89 个屈折形补出可用中文，共 223 个原有入口。前 10,000 词元新补 104 个，关联的 5,221 个词形缺口从 172 个降至 138 个。变更之外的范围没有发现可用或原始中文覆盖变化。

原 352,202 个查询入口不增加。旧报告基本多文种平面汉字口径为 215,363。按上轮逐词 TSV 的完整 Unicode Han 口径，原始中文为 215,383，定向查询实测净增 212，反算 215,595（缺 136,607）。223 个可用中文增量中，有 11 个入口曾有汉字记录，但原来没有可用展示。全量数字来自固定全集与定向差量，29,954 个入口经过本轮正式查询。

260 条新增义项全部通过原 POS 写入及展示投影，匹配 260、冲突 0、阻断记录 0。11 个入口的可用译义仅在完整词卡“少见及专门义”等分区，迷你卡按现有回退规则可见。旧词条各词性覆盖差距另列在 `coverage.json` 的 `byPos`，如 P0 名词 2,032/2,225、动词 1,096/1,282、形容词 725/888。这里的分母包括源记录可见的不同 POS，无法表示这些用法都属于高频。

| 示例 | 旧迷你卡 | 新迷你卡主释义及证据 |
| --- | --- | --- |
| `nah` | 无可用中文 | 感叹词「不；才不」，Simple 对应口语否定 |
| `ooh` | 无可用中文 | 感叹词「哇；哦」，英文 Wiktionary 的惊讶义 |
| `ranger` | 无可用中文 | 名词「护林员；公园巡护员」，另保留军事义 |
| `stressful` | 无可用中文 | 形容词「让人有压力的；令人紧张的」，Simple 原义 |
| `texted` | 无可用中文 | 动词「发短信」，`text` 源表声明的过去式 |
| `manning` | 无可用中文 | 动词「值守；就位操控」，`man` 源表声明的现在分词 |
| `recast` | 无可用中文 | 动词「重塑」，PWN3 铸造/重新塑形义和 COW 同 ILI |

前 10,000 个词元余 48 个待补。其中 P0 的 `ben`、`terry`、`beth` 有低频同形义，给这些义首位会误导。P1 仍有通用译义缺证据、词性缺口、来源范围不足等情形。前 10,000 词元的剩余 138 个屈折形没有经批准的同词性衔接。P2 仍缺 1,688 个词元、66 个屈折形。待处理明细在按实际频率排序的 `pending.jsonl`。

## 来源、许可与修改方式

| 来源 | 新补充记录 | 证据与许可 |
| --- | ---: | --- |
| Simple English Wiktionary | 174 | 现有 word-details 固定分片、词性、定义及原始索引 ID。含 92 条显式同词性词形补全。CC BY-SA 4.0，适用的数据改编以相同许可提供。 |
| Open English WordNet 2025 core | 52 | 现有 word-details 固定分片。保留英文定义、原 ID 和项目译文标识。CC BY 4.0 和 WordNet 归属。 |
| English Wiktionary via Kaikki | 2 | 本地 `ooh` 快照的两个感叹词义。保留抽取行、原定义、查询链接和文件哈希。CC BY-SA 4.0。 |
| Chinese Open WordNet 1.0 / Princeton WordNet 3.0 | 32 | 只采用 PWN 偏移、ILI、词性同时一致且复核通过的原始中文。保留 COW 词项 ID 和 PWN 词义 ID。两项 WordNet 许可全文随词典分发。 |

总计 260 条可追踪词义记录。独立词元 168 条，屈折词形 92 条。Wiktionary 和 EWN 段是根据已授权英文定义编写的项目译文，记录为开发者核对；COW 段采用来源中文。记录的批准状态不等于独立语言专家审校。处理沿用现有 Wiktionary、EWN、WordNet 归属，未引入商业词典内容或新的运行时依赖。

库存中所有 1,870 个缺可用中文的词元与 COW 1.0 进行匹配。匹配取得 94 个词元、96 个概念候选，实际选择 32 条。拒绝示例有 `anyways` 的「怎么」、`insistent` 的「颠覆性」，`gumbo` 的「羊角豆」可对应来源植物义，仍不足以代替日常食物义。某些已存在英文定义仍无可信细义对应，例如 `ahem` 的本地 EWN 名词记录无法作为默认感叹词义。原始记录保留。

官方来源与复现定位：[Chinese Open WordNet 1.0](https://github.com/bond-lab/cow/releases/tag/v1.0)、[OMW English 2.0](https://github.com/omwn/omw-data/releases/tag/v2.0)、[Open English WordNet](https://en-word.net/)、[English Wiktionary 版权](https://en.wiktionary.org/wiki/Wiktionary:Copyrights)。COW 1.0 原包 SHA-256 为 `cdfa3ad70ab8f076355075636f977ba629b95adcde7fa3ea3f7c7277ce763acf`，OMW 英语包为 `0e09dfb7f096bc3f10b9de68ffecf13839fa22ae46fd9b227cec890d204ca1dc`。新增版权和修改声明见 [词典 NOTICE](../public/dictionary/NOTICE.md)。

## 回归、性能和限制

- 历史 279/279 条在本轮前后保持迷你卡/完整卡首义、语境状态、来源身份、关联及 IPA 快照一致。沿用已验收的 159 条原合适、23 条证据支持修复、16 条待比较、81 条未解决。182 条合适或已核实修复，97 条待确认，本轮无新增历史语境修复。
- 另测 22 个分层源定义样本，覆盖 P0、P1、P2、四条来源路径、名词、动词、形容词、副词、感叹词及同词性屈折。修改前 0/22 有目标首义。修改后 21/22 命中样本的目标 POS 和中文首项，`refill` 无语境首项为已核实的名词「补充装；替换芯」，在 “Please refill the bottle.” 的两种真实词卡均以动词「再装满；重新加满」为首义。此处是开发者按来源复核的样本，不计算独立语义准确率。其余多义词中，`paycheck` 的「工资支票」与「工资」排序、`doomed` 的一般与致死语境仍可继续细分。
- 223 个变更入口逐一与基线比对。旧源证据全部保留，英文详情（包含 IPA）逐一深度相等，新增中文不带 IPA、音频、缓存变更，用户手动释义、学习数据库、OCR、PiP、语音模型和界面均无代码差异。
- 隔离 Chromium，320px 与 1100px，真实文章选词验收 36 张词卡，包含 28 张核心/常见义验收及 8 张补充验收，零页面错误和横向溢出。完整词卡实测 `quarterback` 在“少见及专门义”可展开读取。截图示例 `after-320-texted.png`、`after-1100-ranger.png`。仅访问本地正式构建，未调用远端词典、下载模型或使用个人浏览器资料。
- 正式测试 165 组文件、1,617 项通过，包含原 1,608 项。TypeScript 主项目和语音配置通过，Vite 正式构建、差异检查通过。构建原有主包大小告警仍在；相较同基线项目构建日志，入口 JS 从 345.75 KB gzip 增至 372.40 KB gzip（+26.65 KB），没有新增词典请求或运行时依赖。

| 同机查询 p95 | 修改前 | 修改后 |
| --- | ---: | ---: |
| 无语境冷查 | 64.90 ms | 64.07 ms |
| 无语境热查 | 2.16 ms | 2.26 ms |
| 有语境冷查 | 67.05 ms | 65.60 ms |
| 有语境热查 | 2.37 ms | 2.49 ms |

本机 arm64，Node 22.23.2。28 词（22 个增量、6 个对照），每类查询、每版本 84 个应用冷查、420 个即刻热查。交替执行，两边均保留相同的操作系统文件缓存。热查 p95 增加约 0.10–0.12 ms；本测试未测完整网页首次加载。高频覆盖扫描约 242 秒。脚本和机器输出记录在 `performance.json`。

## 修改文件与复现

- `src/dictionary.ts` 接入缺口词条的独立 JSON。词形证据保留根词、原定义、词性和屈折标记，不新增 IPA 记录或改写原有词形还原。
- `src/high-frequency-chinese.json` 保存逐义项补充，`src/sense-provenance.ts` 识别 COW 分发来源。
- `scripts/high-frequency-chinese-{reviews,cow}.tsv` 保存复核选择，`scripts/build_high_frequency_chinese.py` 生成固定范围、候选和最终数据文件。
- `scripts/check-high-frequency-chinese.mjs`、`scripts/bench-high-frequency-chinese.mjs` 和 `tests/high-frequency-chinese.test.ts` 提供高频覆盖、历史语境、词性投影及性能回归。
- `public/dictionary/NOTICE.md`、`public/dictionary/licenses-v0313/COW-1.0-LICENSE.txt` 记录来源及许可。忽略项仅新增本轮生成的审计目录。

在现有固定快照的项目根目录执行：

```sh
python3 -B scripts/build_high_frequency_chinese.py
mkdir -p .test-tools/high-frequency-chinese/baseline
git archive 36b7e46cf6d8fd24329b36bc025061715a3812d5 src | tar -xf - -C .test-tools/high-frequency-chinese/baseline
node scripts/check-high-frequency-chinese.mjs
node scripts/bench-high-frequency-chinese.mjs
npm test
npm run build
git diff --check
```

上游快照路径和哈希固定在生成脚本。首次需要已有本地词频、词典和上轮基线缓存，以及放在 `.test-tools/high-frequency-chinese/sources/cow-1.0.tar.xz` 的 COW 发布包。大文件留在 `artifacts/high-frequency-chinese/`。其中 `inventory.json` 是词元/词形分层，`accepted.json` 保留词性和来源证据，`coverage.json` 是前后对照，`history-279.json` 是逐句回归，`pending.jsonl` 按词元频率、同词元词形次数排序。浏览器数据、截图和运行日志同目录保存。
