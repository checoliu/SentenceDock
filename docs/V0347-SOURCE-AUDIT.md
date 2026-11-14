# V0.3.47 来源与授权审计

基线d73b9ac4c1808d2af1aad3971bff9e83a8dd6526，ui-hints-wip、起始干净。只做一次必要项目检查。没有运行时改动，App仍V46；新60已在实现前独立冻结（20阶段检查/40最终盲测），内容未解封。

## 授权边界（2026-11-14）

项目内没有可验证的Cambridge/Youdao正式产品使用或离线分发授权，未发现项目.env文件；已有Cambridge仅为查询/核验URL，不是其正文。此结论只限项目资料，不冒称审阅了用户在项目外的合同。未注册账户、使用密钥、调用收费接口或保存商业词典正文。

[Cambridge官方API条款](https://dev.eim-ciip-cambridge.org/api/terms-and-conditions)的官方索引指明评估用途、产品需另行申请、禁止缓存；[官方数据许可](https://dictionary.cambridge.org/license.html)与[开发入口](https://dictionary.cambridge.org/develop)指向专门授权。直接请求403/超时，未绕过；许可判断保留索引与访问范围局限，不声称拿到完整协议或签约许可。产品/离线授权待确认。

[Youdao官方词典API文档](https://ai.youdao.com/DOCSIRMA/html/dictionary/api/ydcd/index.html)实际可读：需单独接入，明确禁止缓存、再利用/转卖。[服务条款](https://ai.youdao.com/DOCSIRMA/html/agreement/terms/ydzyfwkt/index.html)另有限制。[普通翻译API说明](https://fanyi.youdao.com/openapi)不能代替词典授权。首页访问超时不作批量重试。没有对应授权，不接入或缓存数据；继续合法本地治理。

## 当前真实内容源

Wiktionary中文/英文/Simple及CC-CEDICT/MDBG按既有CC BY-SA 4.0；COW/PWN3按独立WordNet许可保留Bond/Wang、Princeton/OMW归属；EWN2025为CC BY4.0并保留WordNet notices；koreader汇编仅已许可的Wiktionary/WordNet内容，不将汇编代码许可证冒充上游数据许可。CMUdict仅其既有美式音素衍生IPA，保留原BSD式许可。各具体版本/SHA/原许可文件仍在public/dictionary与public/word-details的manifest/NOTICE/licenses，项目代码许可未改。

允许按各源条件离线存储、修改与分发：CC BY-SA数据改作保留署名/同许可，WordNet/EWN/CMU遵守各自通知与归属；商用并非免除这些义务。没有新增GPL英式ipa-dict、ECDICT或商业数据。

下表是实际原资产扫描（不重复计lexicon-v0315衍生索引）。存储补充之间有重复，**不是运行时唯一词数或正确义项数**。显式概念ID含抽取/项目标识，并不等于官方senseKey或已验证关系；记录/抽取ID也不能一概声称外部词典senseId。
|数据族|存储词条|义项记录|中文|英文定义|记录/抽取ID|显式概念ID|
|---|---:|---:|---:|---:|---:|---:|
|cc-cedict|46703|87290|87290|87290|87290|18196|
|cow-pwn3|63666|77235|77235|77235|0|77235|
|en-wiktionary|8908|25337|25337|25337|23723|23723|
|ewn|130410|177853|0|177853|177853|0|
|koreader-compilation|99346|132480|132480|132363|132480|0|
|simple-wiktionary|59069|70066|0|70047|70066|0|
|zh-wiktionary-legacy|180097|238978|238978|7|120892|120878|
地区IPA另有247,392条记录：CMU135,143、英文Wikt80,500、中文Wikt31,749；不与嵌入音标混算唯一读音。448条完全重复存储记录，160,816个“同中文/多身份”桶均为审计线索，不自动合并或认定错误。同概念不同完整英文字符串桶本次扫描0，不等于没有来源语义冲突。详见source-census.json，逐文件SHA和计数可复算。

数据存在、被加载、身份可追溯、语义正确四层分开。元数据扫描不判断语言准确性。已冻结200词风险池：28用户优先+现有词频中有多记录/POS的词，来源及实际列表索引保留在audit-pool.json；这是200结构扫描，不是200词专家审校。

## 当前风险与可安全范围

P0：flat侧扁/水平误层级；旧样本sharp、atmosphere、caught出现中文/英文范围疑点，需要精确源记录复核，不能批量改译。P1：train已修的词性回归应保护；run/lead/hold/present等同POS候选存在但缺语境关联；lead“过活”与live来源缺口的失败实验不能重用。P2：journey等近义重复/风格，只能显示投影处理。English/American、she/he/him/whom、of/the/beside/preserve已修来源/词性须回归，不以词头统一覆盖。

安全工作是：派生证据模型明确内容源与核验参考、缺ID保持unresolved；已有精确源纠错机制治理已证实的错误；来源支持的有限投影及用户主动查询链接。不能做未经授权的剑桥/有道API或离线正文、模糊关联、源计数排序、强制synset。不能将“有中文/sourceId”写成已验证。

审查：本阶段仅审计脚本/统计/报告，不改源数据、学习记录、OCR/PiP/TTS。全量1322、双TypeScript、正式build及diff通过；原资产格式中的flat-entry引用单独处理，不伪造外部sense ID。下一阶段进行来源投影和有证据的修复。完整本地SHA后续状态与最终汇总记录。
