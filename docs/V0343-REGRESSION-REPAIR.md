# V0.3.43 回归修复

基线3aa36ed99723de490742ecf6618063fb9dccc02c，ui-hints-wip，起始干净。只检查一次项目基线；原76、100及报告保留，新60已由独立助手预先冻结，本实现尚未解封。

实际失败：scripts/lib/v0342-experience.mjs的N019，Our train leaves from platform eight. 详情就绪后首项为verb训练，预期noun列车。PWN04468005-n已有完整railway cars定义与合法中文，断言正确，不改期望。leaves同时是名词复数和动词三单，旧规则把所有N/V同形后继都拒绝为谓语。现仅在完整、短的介词补语和无第二谓语时允许名词主语边界；record stores sell等反例仍拒绝。

flat原句The surveyor placed the instrument on a flat, horizontal surface. 旧规则把逗号当名词短语结束，提升了浅苗床名词。现逗号后必须有明确限定词主语和有限谓语才作完整从句边界，保留During the second test run, the prototype stopped…正确名词。flat回到adj平坦的/扁平的；来源仍是叶柄/比目鱼侧扁定义，不能计作目标“水平”的严格细义修复。

先红后绿：新11条中5项最初失败；最终相关42/42、全量1312/1312（142文件）、双TypeScript、build、diff通过。新增测试包含真实train/flat、train动词、flat名词、其他N/V同形和复合名词反例；源身份、合法成员、手写、IPA保持。

复用对照器执行76+100+262历史记录+36旧独立语境，已有确认语义、音素路线和原始资料不变量通过。只有N019/N046首项变化，无其他首义变化。旧76仍34适合/30不适合/12待核；100中94明确参考：词义54→55，POS80→82，词义+POS52→53。flat的显示改善与严格词义仍失败分开统计。

实际隔离Chrome运行原完整断言：24新词卡、真实Canvas→OCR→原生PiP、双口音、收藏、Escape焦点及刷新均完成，N019最后“应优先列车”断言通过。截图/原始结果见v0343；此构建只用于针对性复测，最终版本再做统一跨页面验收。没有个人Profile、外网或用户数据操作。

修改：src/contextual-syntax.ts；版本标记；11条测试及真实夹具；复用语境对照器与基线/当前HEAD分离的审计参数。结构化差异审查：不加入词头答案、全局权重、IPA绑定或新数据；原有肯定匹配优先级保留。全量无语境与性能留到最终统一对照，当前不宣称性能改善。

剩余：同POS细义、flat水平义、OCR未知限定词/嵌入情态词/被动等安全句法证据。没有修那3条混合OCR，也不改TTS。提交完整SHA记入连续状态及最终汇总。
