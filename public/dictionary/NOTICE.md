# 离线英汉词典来源与许可

词条文字、音标、词性及词形数据：中文维基词典贡献者（Wiktionary contributors）。原始文本依据 **CC BY-SA 4.0** 使用与再分发，生成的本地词库及补充快照也按同一许可提供。此许可适用于词典派生数据，不对用户独立撰写的学习笔记或应用代码自动赋予许可。

- 原始项目：https://zh.wiktionary.org/
- 版权声明：https://zh.wiktionary.org/wiki/Wiktionary:版权信息
- 协议：https://creativecommons.org/licenses/by-sa/4.0/
- 离线协议全文：[CC-BY-SA-4.0.txt](CC-BY-SA-4.0.txt)
- 结构化数据：Kaikki / Wiktextract，Tatu Ylonen 及贡献者，https://kaikki.org/zhwiktionary/rawdata.html
- 抽取工具的 GitHub：https://github.com/tatuylonen/wiktextract（MIT）；本项目没有复制或运行其实现代码，只转换其公开数据。
- 原始数据包：https://kaikki.org/zhwiktionary/raw-wiktextract-data.jsonl.gz
- 维基转储日期：2026-10-01；抽取日期：2026-10-20。
- 原始 gzip SHA-256：`a7a3ce61d0b525874c5089ca8f77e32636b07b62bac6031c49498e5ed0b75e33`。

每个词头来自同名 Wiktionary 页面，例如 hospital 的原文为 https://zh.wiktionary.org/wiki/hospital 。贡献者及完整修订历史见 https://zh.wiktionary.org/w/index.php?title=hospital&action=history ，其他词头将 URL 的 hospital 替换为该词头的 URL 编码值。此种来源链接归属原站，不代表其为应用背书。

补充数据 `scripts/wiktionary-supplement.json` 保存了常见基础词的字面释义与各词条修订号。`manifest.json` 的 supplementRevisions 提供词头至修订号映射，可通过 `https://zh.wiktionary.org/w/index.php?oldid=修订号` 查看对应版本，并访问其历史列出贡献者。

## 本项目的变更

仅保留英语词条的中文释义、音标、词性和已记录词形，按首字母分片并生成反向词形索引；去掉其他语言、无中文的抽取异常、引用例句、音频与媒体链接。为旧格式基础词条补充从原文提取的字面义项；不生成释义。简繁体保持来源原样。原站数据可能缺漏或错误，本应用不将候选释义视为已确定的上下文翻译。

当前 84,846 个规范化词头、93,617 个词条记录、31,618 个词形索引键。数据转换器及补充提取器位于 scripts/，不在运行时执行。软件运行仅请求本机 `/dictionary/` 静态资源，不查询外部服务器。上面的互联网链接只有主动访问才需要联网。

## V0.3 selected Chinese supplement

v03-*.json are independent derived shards, not changes to the original dump. Chinese Wiktionary official revision/expanded definitions and English Wiktionary explicit Mandarin translations via per-word Kaikki JSONL; Wiktionary contributors, CC BY-SA 4.0. Full revision URLs, original content hashes and shard hashes are in v03-manifest.json. Only literal Chinese meanings/translation fields are retained, no commercial quotations or audio. Source sense distinctions and POS are retained; OpenCC normalizes copies on display. This license does not change the application's code license. No claims of full CET syllabus or all-headword coverage.

### V0.3.3 reviewed lexical supplement

Wiktionary contributors, CC BY-SA 4.0. Four literal current-form entries were added to v03-i/l only; base dump unchanged. Fixed revisions, content hashes, selected glosses and independently checked POS are preserved in v03-manifest.json / lexicalV033 and scripts/lexical-v033-supplement.json. No quotations/audio. Normalization is display-only. Application code license is unchanged.

## V0.3.11 selected Mandarin quality supplement

`v0311-*.json` derives only explicit Mandarin/Chinese translation fields from selected English Wiktionary headwords, via Kaikki's per-word JSONL. Wiktionary contributors, **CC BY-SA 4.0**, https://en.wiktionary.org/wiki/Wiktionary:Copyrights and https://creativecommons.org/licenses/by-sa/4.0/ . Entry histories/authors: `https://en.wiktionary.org/w/index.php?title=WORD&action=history` (URL-encode WORD). Data remains under CC BY-SA 4.0, including these selections/transformations; the application code license is unchanged.

`v0311-manifest.json` records each original URL, raw SHA-256, selection date, byte count, extracted entry count, quarantined records and output hashes. `scripts/build_v0311_chinese.py` selects a bounded maintenance sample and source-declared base forms, retains POS/source sense/available usage qualifiers, excludes non-Mandarin dialects, quotations, examples, audio and etymology, and merges case-distinct headwords without overwriting. Sources with no Mandarin field remain missing. It does not generate translations or claim frequency rankings. OpenCC normalizes display copies only. Original base and v03 shards remain unchanged.

Malformed translation arguments are isolated rather than displayed as definitions; `scripts/v0311-chinese-exclusions.json` additionally identifies a developer-reviewed uncertain translation by its exact source hash. These records remain auditable in the manifest; no replacement meaning is invented. The maintenance tool does not overwrite its output if source extraction fails. Runtime queries use local shards only; network fetch requires an explicit maintenance `--fetch` invocation, never a learning action.

## V0.3.13 independent additions

Original assets and their attribution remain unchanged. New `v0313-*.json.gz` contain:
- Chinese Open WordNet (Copyright 2013,2014 Francis Bond and Shan Wang), exact PWN3 synset alignment with Princeton University WordNet 3.0 (Copyright 2006), OMW conversion contributors. Each original WordNet license is retained in `licenses-v0313/`.
- DanielGregorini/koreader-dicts en-zh DATA compilation (CC BY-SA 4.0), based on English Wiktionary contributors, COW and PWN3; original compilation ATTRIBUTION, LICENSE and README retained separately. Only explicit Chinese translation fields/POS/definition/qualifiers were extracted. Source HTML, examples, audio, IPA and algorithmic morphology are not redistributed here.
- Chinese/English Wiktionary contributors (CC BY-SA 4.0), bounded public audit-list follow-up snapshots via official revisions / Kaikki; per-page revision, URL, hashes and failed requests in `v0313-manifest.json`.

Changes: offline letter sharding, gzip, exact synset joining (no inferred translation), source metadata, limited declared-form/phrase indexing, removal of Han morphological '+' display markers with raw source fields preserved; Simplified Chinese display uses existing OpenCC. No claim of source endorsement or independent human certification. All bundled CC BY-SA adaptations/compilation are offered under CC BY-SA 4.0 with respective WordNet notices also retained. Application CODE license is unchanged. No GPL/AGPL implementation, ECDICT mixed-origin data, commercial dictionary content or model-generated translations used.

Full source/version/exclusion record: `docs/v0313/SOURCES.md`; distribution metadata: `v0313-manifest.json`; existing `CC-BY-SA-4.0.txt` remains the full CC text. For redistributors: retain attribution, license notices, source links and modification notice, and comply with share-alike for applicable data adaptations.

Additional exact-gloss reverse index: CC-CEDICT by MDBG and CC-CEDICT editors/contributors; original CEDICT Copyright (C) 1997,1998 Paul Andrew Denisowski. Data CC BY-SA 4.0; original header in `licenses-v0313/CC-CEDICT-NOTICE.txt`. Fixed GitHub mirror commit/hash and attribution in `v0313-manifest.json`. Changes: complete explicit English gloss-unit reverse indexing, independent English headword/verb guards, no substring matching, no pinyin or English IPA. Unmarked POS remains unknown. Negative source-alias review in `v0313-review.json`; original terms retained. Source tool code was not copied/executed.

## V0.3.14 语义深度与地区音标

独立分片 v0314-* 不修改原始数据。English Wiktionary contributors 经 Kaikki 的显式中文翻译、地区 IPA：CC BY-SA 4.0；固定快照、逐词 URL/hash/失败及所用版本见 v0314-manifest.json 和项目 docs/v0314。CC-CEDICT / MDBG 与 PWN3 概念对齐属于开发审核的衍生资料，不是独立真人认证，保留 CC BY-SA 4.0 与原 WordNet 条款。只保留来源的中文，不生成翻译。词义分组不构成唯一语境结论。

CMU Pronouncing Dictionary：Carnegie Mellon University，固定 commit 74790861f652b15e4ac49015a90074ad62a27690，BSD-style 原许可完整保留在 licenses-v0314/CMU-LICENSE.txt。仅将原始 ARPAbet 音素及重音按本项目公开、经测试的宽式转换规则表示为美式 IPA；不从拼写预测，不作英式音标，不保证人耳音频与转写逐项一致。未集成 ipa-dict 的 GPL 英式数据或商业词典。

原有 CC BY-SA / WordNet 署名与义务持续适用。本轮没有修改项目代码许可证。

本轮另合并中文 Wiktionary 的两个英语子集（“英語”“英语”，2026-10-01 dump／2026-10-27 extraction，CC BY-SA 4.0，Wiktionary contributors）。只取英语记录的字面中文义项、来源限定和明确地区音标，不导入媒体、引文、例句或词源；两份原始 URL、SHA-256 与版本见 docs/v0314/chinese-english-sources.json 及 v0314-manifest.json。上游词性冲突降为未定词性，保留原字段。转换与衍生分片继续履行 CC BY-SA 的署名、修改说明与相同方式共享要求。

## V0.3.27 本地译文校对

`src/definition-translation-reviews.json` 为基于已随项目提供的 COW／PWN3 与其汇编记录英文定义的校对译文。汇编条目与对应 COW 义项有共享数据谱系。校对表保留原文、词性、来源标识及关联。原数据与词典派生数据继续适用各自的 WordNet 及 CC BY-SA 4.0 声明，应用代码许可不受影响。词卡资料与来源面板分别标出项目校对译文和原始记录。

## V0.4 中文释义质量复核

`src/chinese-meaning-reviews.json` 保存 17 条开发者依据原英文定义校对的中文译义，以及来源驱动的显示优先记录。来源为已随项目分发的 Simple English Wiktionary（2026-10-02 dump，经 Kaikki 抽取，CC BY-SA 4.0，贡献者署名与各条目历史见 Simple English Wiktionary）和 Open English WordNet 2025 core（CC BY 4.0 与 WordNet 归属）。固定 SHA-256 见 `public/word-details/manifest.json`，继续保留原始许可和署名。中文为注明的项目衍生译文，口语缩约单独说明，未导入引文、例句、音频或新 IPA；显示次序代表学习用途的审核选择。旧原始词库保留。

## 高频中文补全

`src/high-frequency-chinese.json` 为独立补充。Simple English Wiktionary 和 English Wiktionary 贡献者的英文定义经 Kaikki 抽取，适用 CC BY-SA 4.0（见本目录协议全文、逐记录链接及词页历史）。Open English WordNet 2025 core 定义适用 CC BY 4.0 和 WordNet 归属，沿用 `public/word-details/manifest.json` 声明。项目据确切的英文定义编写中文，并限于来源明确声明的词形、词性和定义。适用 CC BY-SA 的数据改编以同一许可提供。

另取 Chinese Open WordNet 1.0（Francis Bond、Shan Wang、Luis Morgado da Costa 等，完整声明见 `licenses-v0313/COW-1.0-LICENSE.txt`）并与 OMW English 2.0 中 Princeton WordNet 3.0（Copyright 2006 Princeton University，许可见 `licenses-v0313/PWN3-LICENSE.txt`）按 PWN 偏移、跨语种 ILI 和词性核对。仅保留经定义复核的原始中文词项，不改变所属概念。逐义项记录发布链接、哈希及来源 ID，未导入 IPA、录音或例句。开发复核为释义及关联的有界复查，不构成独立审校。

高频准确性补充继续采用上述 CC BY-SA 4.0 和 Open English WordNet 归属。情态动词和 `used to` 的补充保留对应原用法、词义 ID，中文为项目复核译文。项目仅参考 Cambridge Grammar 的语法区分，未打包该词典释义、例句或 IPA。
