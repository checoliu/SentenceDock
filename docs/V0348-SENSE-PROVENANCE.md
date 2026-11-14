# V0.3.48 义项证据投影

起点56621350226d95146b5d3c88b7488592f0049632，正式查询比较基线仍d73b9ac4c1808d2af1aad3971bff9e83a8dd6526。未触碰用户文件、数据库或原始许可资产。

新增senseEvidence为sourceRecords的一对一派生投影。保存lemma/surfaceForm/POS、完整原始identity、内容来源、英文定义来源、中文来源、地区/限制、各字段核验状态和展示译义；内容归属与核验参考分别存储。PWN synset明确标为concept，不冒充上游senseKey；抽取记录ID也不冒充外部sense ID。资产无真实entry/sense ID时留null，缺证据保持unresolved；POS/synset后缀冲突标为conflicting。已知许可识别仅为元数据检查，不等于语义认证。商业来源无项目授权不能因传入CC标签变成已授权。

已有精确来源纠错的editorialDerivation保留原文、原因及核验URL，最多表示开发者针对该定义的部分核验；不将Cambridge/Youdao改成内容提供者，不将中文核验推导为IPA/语境已核验。没有新增网络请求、后台AI、缓存或跨源模糊合并。

8项新测试先红后绿；全量1330/1330（144文件）、双TypeScript和正式构建通过。534条冻结语境（旧60/已知100/原76/历史262/旧独立36）对d73前后首义、确认状态、词性和lemma变化0；全部raw/details/source/关联/成员/IPA/手写及音素路由不变量通过。比较脚本与原件见.test-tools/v0348，最终浏览器与资源成本在V52统一验收。此阶段不宣称词义准确率提高。

修改：src/sense-provenance.ts、src/word-presentation.ts、tests/v0348-provenance.test.js、共享534语境对照脚本及版本标记。V49真实四词源样本正在单独准备，不纳入本提交。完整SHA由最终汇总记录。
