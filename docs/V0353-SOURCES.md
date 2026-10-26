# V0353 来源与错误分类离线审计

审计保留全部9条旧missingSource。**0条可据此称为“完全没有合法通用来源”**；9条都有已记录许可的EWN、Simple或中文Wiktionary候选。7条在本轮定向词头/表达核查中未找到完整当前义，2条已有合法完整表达核心但未进入当前句候选。结论只针对本地已核验范围，不声称其他未知来源违法，也不声称世界上没有其他合法来源。

本轮只读既有分片、manifest、NOTICE、许可和V0352记录；未联网重验许可、调用模型或浏览器。已知许可是本地既有证据：EWN为CC BY 4.0并保留Princeton归属/免责，Simple与中文Wiktionary为贡献者CC BY-SA 4.0；抽取器程序许可不替代数据许可。逐条原sourceSense ID、候选ID、来源记录路径、原定义、许可归属及输入SHA见[V0353-source-audit.json](V0353-source-audit.json)。

| 案例 | 点词 | 覆盖发现 | 相关候选/原始义项ID |
| --- | --- | --- | --- |
| h011 | case | 本轮核查仅有相关/通用义 | e-1wc0yodj27job, e-3vcdzerbl3vv7 |
| h016 | fair | 本轮核查仅有相关/通用义 | e-e5x1wofaov31, e-3r839rvryfg1h, e-3oln6nsvgrns3 |
| h025 | put | 本地完整表达核心已存在，未关联 | e-1mi3zslxvk9ud, e-snxtwj1jurpv; 本地 oewn-put_off__2.42.00.. |
| h026 | turned | 本轮核查仅有相关/通用义 | e-2dgkhjecfjj9t, e-arw8bnbrcs71 |
| h031 | ran | 本轮核查仅有相关/通用义 | e-x4zzb3m4uxpl, e-1euc55teis43w |
| h036 | picked | 本轮核查仅有相关/通用义 | e-1co4so5julxmo, e-1bzlp6qu1kybk |
| h043 | broke | 本轮核查仅有相关/通用义 | e-1mkeipjzi50wq, z-17p8n0w5upd7v |
| h045 | got | 本地完整表达核心已存在，未关联 | z-38tcxylutgg9r; 本地 oewn-cold_feet__1.12.00.. |
| h053 | paid | 本轮核查仅有相关/通用义 | z-1ee3qapyitgb9, e-1h94nhdfq3iiq, e-1as7aa24qav56, e-18ptxpdu22pyh |

h025的EWN `put off / oewn-put_off__2.42.00..` 原定义是“hold back to a later time”；合法完整“推迟”义已在`p.json.gz`，旧候选只有put。h045的`cold feet / oewn-cold_feet__1.12.00..` 原定义是“timidity that prevents the continuation of a course of action”，已覆盖胆怯而停止行动；它是名词表达核心，不能篡改成got的动词义。两条属于检索/表达锚点关联缺口，不能一律归成“词典没有数据”。

其余7条分别缺：h011疾病发生实例、h016有利航行、h026中性拒绝邀约、h031偶遇、h036接触习得语言、h043缓解社交拘谨、h053价格过高。相关上位义、过窄义或字面义继续保留；缺完整真实义项或无法验证时不得作为本句确定义。未取得可核验完整源义/关联前只显示候选与不确定状态。合法通用义及其归属均不删除。

全部76+120条逐条多标签分类见[V0353-error-classification.json](V0353-error-classification.json)。分类来自开发复核与旧指标，**不是模型自评、独立真人认证或新的质量分数**；97条旧remaining全保留、全有标签。标签可重叠，不能相加成错误数。4条正确语义拒答的旧词性/词形指标未匹配仍原样呈现，不能据此要求补作确定答案。

| 标签 | 原76条 | 独立120条 | 全196条 |
| --- | --- | --- | --- |
| 数据缺已核验完整合法义 | 0 | 7 | 7 |
| 词形 | 3 | 27 | 30 |
| 词性 | 4 | 15 | 19 |
| MWE误判/范围错误 | 0 | 13 | 13 |
| 上下文忽略/约束不足 | 11 | 19 | 30 |
| 过度自信未拒答 | 0 | 21 | 21 |
| 整句翻译/带入情境短语 | 10 | 15 | 25 |
| 来源不完整/候选链不完整 | 0 | 10 | 10 |
| 中文词义表达缺损/混义或多带情境 | 21 | 49 | 70 |

“整句翻译/带入情境短语”分为contextual_event_phrase=1, contextual_noun_phrase=1, full_definition_clause=1, sentence_fragment=2, whole_sentence=20，没有把所有情境短语都冒称完整整句。另列中文表达标签以容纳词义缺损、混义和多带时态/情境；未把忠实的某个可能义因为未拒答就重新称作字面错译。原形指标不匹配另列3条，不与词形标签混淆。

旧V0352-VALIDATION文本把advance booking online案例写作“旧w47”，但本次196条JSON中的w47实际是“They paid an advance before the work began.”且complete=true；主集booking题实际为w49的“We made an advance booking.”，全部旧196条没有booking online原句。本审计按JSON分类，不编造w47或booking online失败，不改旧报告。旧gold、76/120分母、103可判定分母、17应拒答分母、9条旧missingSource和旧分数完全不改。

复算：`python3 scripts/V0353-audit-sources.py --check`；只读并逐字比较三份新工件。重新生成仅使用`python3 scripts/V0353-audit-sources.py --write`，写入本三份V0353工件。脚本校验196条ID集合、97条remaining、模型/中文审核SHA、英文分片manifest哈希及相关候选到原义项的ID映射。无需模型、网络或第三方依赖。
