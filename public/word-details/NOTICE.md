# SentenceDock 扩展词典数据归属与许可

构建日期：2026-10-24。157,222 个规范化词头，196,787 条词性/来源记录；压缩约 14 MiB。原中文词库在 ../dictionary，未修改。

## Wiktionary 文本与 IPA

Copyright © Wiktionary contributors（维基词典贡献者）。

- Simple English Wiktionary: https://simple.wiktionary.org/ 。固定原始抽取包 https://kaikki.org/simplewiktionary/raw-wiktextract-data.jsonl.gz ，Wikimedia 转储 2026-10-02，Kaikki/Wiktextract 抽取 2026-10-21。
- 原始包 SHA-256：4c76a65a1b2573a2552462922b19143d14696034cca7c54aa1afcea4cdece361。
- beautiful、understood 的补充仅含 English Wiktionary 的原词、词性、音标与原地域标签，经 Kaikki 公开逐词 JSONL 获取；固定快照、各自 URL、SHA-256 和获取日期见项目 scripts/word-detail-ipa-supplement.json 与此目录 manifest.json。其余词条不联网补查。
- 数据许可 CC BY-SA 4.0（不是 Wiktextract 程序的 MIT）。完整条款见 [CC-BY-SA-4.0.txt](CC-BY-SA-4.0.txt)、https://creativecommons.org/licenses/by-sa/4.0/ 。Wikimedia 使用条款：https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use ，词条链接与历史可追溯到对应 Wiktionary 的 /wiki/<word> 页面。
- 加工：筛选英文词头，保留义项、词性、非引用例句、词形及词关系；按字母压缩分片，建立反向词形和已有多词词条索引。音标只按上游显式地域和词性标签归类；无地域的音标不冒充英/美音。排除媒体、商业词典、引文署名片段；不生成音标、释义或翻译。

## Open English Wordnet / Princeton WordNet

Open English Wordnet 2025 core（Global Wordnet Association / English WordNet contributors），源自 Princeton WordNet（Princeton University）。

- 项目：https://github.com/globalwordnet/english-wordnet ，固定核验提交 45fdb60396dc804526b85f21a23c59983c2c396a（2026-10-20）。
- 数据：https://en-word.net/static/english-wordnet-2025.xml.gz 。SHA-256：9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe。
- 英文释义、同义词集、例句、词义关系、词形及句型按 CC BY 4.0 使用，保留 Princeton 原归属/免责条款。完整原文（仅规范化行尾空白）：[EWN-LICENSE.md](EWN-LICENSE.md)、[WordNet-LICENSE.txt](WordNet-LICENSE.txt)。原始数据许可证适用于其内容。
- 加工：解析 LMF/XML，词义关系、派生词与句型按原 sense ID 关联，不从拼写推测；只保留无外部引文标记且包含词头的例句。不使用 Plus/namenet 数据。多词词条只按字面词元建立索引，不声称词频或推荐意义。

## 分发义务与范围

本目录组合加工数据以 CC BY-SA 4.0 分发，保留各部分原许可证及来源。可离线打包及商业使用；再分发须保留归属、完整许可、加工/变更说明，改编 Wiktionary 派生数据继续遵守相同许可，不暗示原作者背书。EWN 原内容仍可按原 CC BY 4.0 / Princeton 条款单独取得。此处数据许可不擅自更改应用程序代码许可证。

未集成 ipa-dict（UK 数据来源 GPL-3.0）、ECDICT（第三方汇编来源未逐项核实）。不复制 GPL 词典程序实现。Kokoro 发音不是音标来源；发音依赖本身的独立许可/分发边界见项目 docs/SPEECH.md。

牛津、剑桥只提供用户主动打开的官方查询链接，不抓取词条、例句或音频。应用没有联网查词、翻译服务或上传学习数据。数据质量可能有遗漏或历史表述，不能据收录顺序确定当前语义。

## V0.2.3 repair (2026-10-24)

The original source archives and Chinese dictionary are unchanged. The builder now retains EWN IPA without a variety label as `unknown`, keeps explicit Wiktionary `raw_tags`, and emits both US/GB when a source explicitly supplies both (for example General-American + Received-Pronunciation). It does not infer accent from spelling or audio filenames. A pronunciation-only love snapshot from https://kaikki.org/dictionary/English/meaning/l/lo/love.jsonl (SHA-256 aca3aedca1928610ebc227b9005bafbc28b885763ea8399d99a74965bd539f65, retrieved 2026-10-24, Wiktionary contributors / CC BY-SA 4.0) is retained separately in scripts/word-detail-ipa-supplement.json. Full regional data and updated shard hashes are in manifest.json. The reverse form index now uses an explicitly declared noun singular instead of treating a plural headword as canonical; entries and provenance are retained.

Dictionary gloss/translation display is normalized to Mainland Simplified Chinese using opencc-js 1.4.2 (MIT software + Apache-2.0 conversion data); licenses are in /licenses/opencc-js/. This is an in-memory view transformation, not a rewrite of raw data or users' own notes. The original dictionary data's CC BY-SA / EWN / Princeton obligations remain in force.

## V0.3.14 独立地区 IPA 补充

新增 v0314-*.json.gz：English Wiktionary contributors / Kaikki（2026-10-01 dump，2026-10-25 extraction，CC BY-SA 4.0）及 CMU Pronouncing Dictionary（74790861f652b15e4ac49015a90074ad62a27690，Carnegie Mellon University，BSD-style）。CMU 原许可见 ../dictionary/licenses-v0314/CMU-LICENSE.txt；Wiktionary 继续适用本目录 CC-BY-SA-4.0.txt。逐文件 hash、原始 URL、地区标签、原音素及转换版本保留，见 ../dictionary/v0314-manifest.json。

CMU 转换只用于美音；英式来自源端明确的 UK/RP 或英国具体地区标签，具体地区独立显示，不把无地区、澳洲、加拿大或爱尔兰记录复制成英美。只查询当前拼写，不把原形 IPA 套给变形词。完整异读保持来源/词性/词义标签，局部前缀不冒充完整词音标。音标与模型声线独立，TTS 路径未改。

本轮另合并中文 Wiktionary 的两个英语子集（“英語”“英语”，2026-10-01 dump／2026-10-27 extraction，CC BY-SA 4.0，Wiktionary contributors）。只取英语记录的字面中文义项、来源限定和明确地区音标，不导入媒体、引文、例句或词源；两份原始 URL、SHA-256 与版本见 docs/v0314/chinese-english-sources.json 及 v0314-manifest.json。上游词性冲突降为未定词性，保留原字段。转换与衍生分片继续履行 CC BY-SA 的署名、修改说明与相同方式共享要求。
