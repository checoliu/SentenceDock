# V0.3.18 来源、许可与修改声明

本轮没有新增词典、音标、模型、依赖或付费服务。原始版本、SHA、许可全文与归属继续见 `public/dictionary/NOTICE.md`、各 v0313/v0314/v0315 manifest、`licenses-v0313/`、`licenses-v0314/` 及 `docs/v0313/SOURCES.md`、`docs/v0314/SOURCES.md`、`docs/v0316/SOURCES.md`。原许可资产未修改。

归属：Wiktionary contributors（Kaikki/Wiktextract 固定快照）、koreader-dicts en-zh compilation、Chinese Open WordNet 的 Francis Bond / Shan Wang、Princeton University / WordNet / OMW、CC-CEDICT 编辑者 / MDBG。固定高频词表仍为 FrequencyWords 2018 聚合词频、NGSL 1.2、NAWL 1.2；CET4/6 仅为历史开发样本，不能称为完整考试词表。分母与源 hash 沿用 `docs/v0313/wordlists.json`。

新增 `src/sense-corrections.json` 是对既有资料的可撤销、固定来源修正层；中文文本逐字来自记录的本地合法证据。每条保存词头/POS/来源URL/记录ID或其缺失状态/原英文/原中文/标签/领域、原义、改正义、原因、证据、审核级别。仅在查询保留的原中文与全部元组一致时生效；不会因为 trim/OpenCC 后碰巧相同而接受漂移原文。撤回相应修正行即可恢复原展示；不需要改原始词库或个人记录。

原记录、原始查询、Source Records、sourceIdentity、Semantic Associations 与 unresolved 不改；修正作用于其规范化派生事实，再进入统一展示投影。旧 `groups`/`semanticGroups` 保留兼容性，不能视为修正后的事实。修改不是给不确定记录强赋 synset，也不是 CSS 隐藏。

上述修正资料、分层审核输出和目标词条摘录涉及 CC BY-SA 4.0 的部分继续按 [CC BY-SA 4.0](../../public/dictionary/CC-BY-SA-4.0.txt) 提供，保留所有适用 WordNet 通知。不把数据的共享要求改写成整个应用代码许可证；用户独立笔记的权属与内容不变。

小规模语义复核参考了 Wiktionary 的 [English](https://en.wiktionary.org/wiki/English)、[American](https://en.wiktionary.org/wiki/American) 及 [Oxford English](https://www.oxfordlearnersdictionaries.com/definition/english/english_1) 官方查询页面。Oxford 只用于核对 England/Britain 范围，不导入其正文、中文、例句或音频；正式中文修正来自上述本地许可资料。没有批量抓取商业词典。

审核方法明确分离：程序结构/编码检查、固定来源与英文定义交叉核对、独立真人语言审校。本轮只有前两类和选定记录的开发审核；跨源一致可能共享上游，不等于独立正确性证明，没有真人认证或模型自评。本轮 Qwen/Ollama 请求为0，AI 建议/采纳/拒绝/不确定均为0。
