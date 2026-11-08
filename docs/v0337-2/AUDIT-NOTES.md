# V0.3.37.2 新36条中首义不合适9条：源证据审计

基线 `0cacc1bb4f04b9575bfac97d052d72665dc55f07`。本次为独立开发助手核对，不是真人语言认证；只写本说明和 `NINE-SOURCE-AUDIT.json`。没有修复生产逻辑，没有新增通过率声明。

## 选择与真实性

严格从 `docs/v0337-1/holdout-review.json` 的 `finalRunId=final-snapshot-f85938b1907b` 选择 `after.firstMeaningFit === false`，再连接实际 `regressions.json.gz#/sets/after/holdout`，得到 H02/H04/H06/H07/H09/H12/H15/H20/H22。当前36条首义分布仍为24适合、9不适合、3不确定。

快照 SHA-256 `f85938b1907b0b87c04214931ef884625a0ff49ae0e4783744b851eb617b4ec5`、冻结 holdout SHA-256 `11a34cd046dcd69ec80532b11a1de1633bf4c3d52662e426680ec078d337e7ca` 均与最新审核一致。每条完整句、首来源、目标候选来源、词形、POS、contextMatch、语音路线及原始 canonical identity 见 JSON，候选均直接复制实际 sourceRecords，未编造翻译。

并行开发在文档生成期间改动了 `word-presentation.ts`、`WordEditor.tsx`、`MiniWordCard.tsx`；本审计随后用 `git show` 重读这3个基线对象并核对所引代码与行号。JSON inputs 的 sha256 统一标记基线版本，另保留生成时工作区hash与排除说明，避免把后续修复混入本次诊断。

## 结论

9条都有合法的上下文中文候选。当前首义中未查实新的源译文本错误或 source identity 错绑；主要是合法目标未被选中与默认展示排序。H07/H22 另有首 POS 错；held→hold、led→lead、closed→close 的过去式/过去分词关系已经存在，不能把这3条统称还原失败。

9条均未声明 `senseMatched`，0条 `reading.status=matched`。H20 仅正确确认 verb POS，未确认句义或读音。`wrong-certain=0` 是没有错误确定声明，并不证明默认首义正确。

| ID / 词面 | 当前首义与英文来源要点 | 已有合法目标 | 主要根因 |
| --- | --- | --- | --- |
| H02 run | 奔跑；跑；跑步 / move fast using feet | 操作；管理、经营 / direct or control businesses | 同POS义项未选；run无已审管理绑定 |
| H04 learn | 习得 / gain knowledge or skills | 得知、获悉、意识到 / become aware | 同POS义项未选；倒装句不在简单邻接语法槽 |
| H06 held | 使保持某状态；保持；维持 / keep in a state | 抓，拿，持；拿；持 / to grasp | 词形已识别；hold绑定未传给held，目标部分在common |
| H07 led | 发光二极管 / LED noun | 带领；引导；引路 / take somebody somewhere | 默认noun错；中断主语与词形未用于选POS/义 |
| H09 lead | 领先 / advantage in a race | 铅 / metallic element | 精确目标绑定存在，但只覆盖made-of窄frame |
| H12 record | 最高纪录 / extreme attainment | 纪录、记录 / information in physical medium | 目标在common且未匹配；冻结参考缺中文不等于源库缺中文 |
| H15 present | 当今；现在；目前 / time happening now | 礼物 / something presented as a gift | 精确目标绑定存在，但只覆盖birthday相邻frame |
| H20 wind | 卷绕；弯曲；盘绕 / extend in curves and turns | 上发条 / coil spring of mechanical device | Please已选verb；little mantel/完整尾从句超出义项frame |
| H22 closed | 关；关着的；关闭的；闭合的 / not open (adj) | 关；关上；关闭；闭 / make shut (verb) | 默认adj错；already与复合前缀使完成态语法槽失配 |

A-H 的精确定义及逐条结论见 JSON：C排序与G未确定状态突出普通首义覆盖全部9条；D为H07/H22。F记录绑定/语法覆盖门槛，**未证明精确来源身份损坏**。E没有查实缺失/错误词形关系。H未查实新9条存在实质目标争议。宽泛的 learn gain knowledge 或 hold keep position 有上位语义重叠，本审计依据完整句和更具体合法来源确认当前首中文未表达目标；不把这种判断宣称为真人认证。

## 具体来源身份与后续可关联证据

以下是来源证据，不是要写入生产的答案表；完整 sourceId、sourceRecord、sourceSynset、license 与 exact identity 均在 JSON。

- H02：Kaikki run `a4c6ed9ed36803738aef`（经营 / to be in charge of）、`58cacd12832bb3957e0d`（管理）；PWN/COW `02443849-v`。
- H04：CC-CEDICT→PWN `609f4189814f7538b60b:00598954-v`（得知），另有获悉/意识到独立合法记录。
- H06：中文Wiktionary `zh-hold-en-verb-AWd76Mja`（抓，拿，持）；Kaikki `5f1d7c8a5bdcabee8548`（拿 / to grasp）、`55fe8ae1a3bd6ac8c447`（持）。现有旧hold规则的legacy canonical identity也仍实际存在，未腐坏；不能凭同译文合并新旧来源。
- H07：PWN/COW `01999798-v`；koreader `…:lead:verb:1`。已有lead引导规则的精确身份存在，但clicked spelling为led。
- H09：PWN/COW `14643467-n`；koreader `…:lead:noun:2`；Kaikki `627ee1950e6b24032b94`。已有金属绑定，不覆盖本句。
- H12：Kaikki `a088fcda775043a9a72c`（记录 / information put into a lasting physical medium）、`a3635fb43cdf5cd3580f`（纪录，同英文定义）；koreader `…:record:noun:4`（纪录, 记录 / information in temporary or permanent physical medium）。这些不是新译文；冻结参考的 `missingChineseGloss=true` 保持原样。
- H15：PWN/COW `13268842-n`；koreader `…:present:noun:2`（礼物）。
- H20：PWN/COW `01522052-v`；koreader `…:wind:verb:3`（上发条）。
- H22：PWN/COW `01345109-v`；koreader `…:close:verb:1`；Kaikki `289f685e0c74dc328102`（关上 / move a door）。

H12 原“球队胜负”定义配“最高纪录”的2条错译仍保存在原始sourceRecords，但已有精确review隔离。本次最新首义为另一条合法“最高成绩”来源，只是与纸面信息记录不合。不能把所有最高纪录都当错译删除，也不能把历史隔离计作本轮9条已修复。

## 与旧9条的区别

旧9条来自24条总体，ID是03/04/05/07/10/13/15/16/18，不能与新36条直接交换。共同目标义家族为新H02↔旧15、H04↔16、H06↔18、H09↔05、H15↔10、H20↔07。H12↔旧04仅词头相同：旧“买record”可指唱片或资料，新“paper record of every parcel”目标为纸面信息记录。H07/H22是新目标；旧03命令record和旧13名词use不是新9条成员。旧文分类字母与本次A-H含义也不同，不能原样继承。

## 语音静态路由

`WordEditor` 把 clicked `selection.word`、`model.candidatePos`、`model.contextMatch?.reading` 交给 `AccentPronunciation`。`contextualPhonemes()` 只接受 `status=matched`、当前词面和精确读音来源身份。9条都不满足 matched，因此 US/GB 音素参数都是 undefined。

启用Kokoro且就绪后按钮调用 `playSpeech(clickedWord, selectedAccentVoice)`，准备时是 `{prepareOnly:true}`，不会传 `{phonemes}`，也不会把来源句或lemma当作本次单词发音参数；是独立单词试听路线。既有声线/语速/模型未变。此处“实际路由”指现有参数推导，未声称执行了音频。

H09/H12/H15/H20 的 `contextReading={status:uncertain}` 导致上方语境IPA不选，显示读音待确认。H02/H04/H06/H07/H22 的contextReading缺省，按钮可以回退普通词典citation（有candidatePOS时按其过滤），但快照未保存该具体普通citation IPA，且本审计没有浏览器复现，因此不编造具体显示值。冻结IPA参考在JSON单独标记为参考，绝不冒充运行时选中结果。

## 可以安全泛化的改进方向

1. 明确“当前语境未确定”的展示契约，让阅读简卡、compact、完整卡与浮窗一致；保持候选和已保存人工内容，不用频次默认冒充当前句义。
2. 在受限语法证据下传递已验证词形/POS，再与精确source identity关联；保留LED/形容词closed等真实竞争分析。
3. 将POS、句义、地区IPA和模型音素四个结论分开；H20证明正确POS不自动修复词义。
4. 只基于已授权来源与可检验的论元关系扩大覆盖，同时保留标题、命名、歧义和缺词时的弃答。不能逐项加入repair shop、glass、pigment、scarf、little mantel或这9条原句作为答案特例。
5. 对源译错只精确隔离实际错译记录；冻结Gold保持不变，后续新测试与改进需另设独立分母。

## 已验证与限制

实际执行了：最新run与快照/holdout SHA-256一致性检查；严格false筛选与9条ID断言；完整首义来源identity在真实sourceRecords中的成员检查；候选逐项copy及来源指针检查；现有绑定identity存在性检查；JSON可解析、字段/数量与文档一致性检查；21份输入均通过基线Git对象hash核对；仅所授权两份文档的差异检查。

未执行浏览器、音频、模型、真人听感，也未在此只读审计子任务运行npm test/build。没有读取docs/v0338新Gold、没有修改冻结Gold、源码、测试、原始词典、学习数据或发音偏好；未提交。其他并行任务的文件修改不属于本审计。
