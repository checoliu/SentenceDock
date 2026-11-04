# V0.3.18.1 来源与修改声明

没有新增词典、模型或依赖，没有写入实验副本。全部正式词典/IPA资产、许可文本和署名保持原样，沿用 `public/dictionary/NOTICE.md`、v0313/v0314/v0315 manifests 与 `docs/v0318/SOURCES.md`。

本轮新增的候选排序审核数据只引用现有中文 Wiktionary（CC BY-SA 4.0）与 Simple English Wiktionary（CC BY-SA 4.0）固定快照，以及 Open English WordNet（CC BY 4.0）既有定义/例句。归属继续为 Wiktionary contributors / Simple Wiktionary contributors、Global WordNet English WordNet contributors 及原通知中的相关编辑者。COW/PWN3/CC-CEDICT 查询证据仍保留其原来源和适用通知。

`src/context-ranking-reviews.json` 保存两条精确源身份、原中文、英文来源类型/义项ID/定义/语法标签、触发结构与开发审核级别。book 的实体释义取自 simple:book:noun:0，pen 取自 simple:hold:verb:0 的例句，bowl 取自 oewn-hold__2.35.00.. 的例句；没有对未知名词自动推断实体类别。果酱只在现有果酱源身份和 simple:preserve:noun:1 定义同时有效时前置。

上述审核元数据、真实词条测试摘录和对照输出涉及 CC BY-SA 4.0 的资料继续按相应许可提供，保留 EWN CC BY 4.0 与适用 WordNet 通知；不修改整个应用代码许可证或个人笔记权属。许可全文与版本/hash由既有NOTICE/manifests追溯。

`tests/fixtures/v03181/source-results.json.gz` 为精确Git基线30017db的hold/preserve/make查询及英文资料快照，只用于测试，不作为新的生产词库。可在基线工具准备后用 `SD_WRITE_FIXTURE=1 node scripts/audit_v03181_safe.mjs` 重建；本轮重建逐字节一致。

本轮仅开发来源核对和代码审查，无独立真人语言审校、无AI建议或生成翻译、无Ollama/付费服务调用。英文定义支持的是局部语境候选，不等于来源语义身份被确认；unresolved不因本轮审核而改变。
