# V0.3.40 既有句法框架与短语来源清点

结论：**本次37条失败中，没有找到可以直接采用、无需补充身份核验的通用细义框架修复。** `used to`的EWN框架虽唯一，完整英文定义与既有中文PWN记录不相同；不能靠截断定义或近义猜测建立关联。`criminal record`则已有完整短语、明确同义关系和相同PWN身份，适合研究受限的候选偏好，但仍须保护引用/标题及未决范围，不能因此自动确认句义或IPA。

这是另一名开发助手的只读来源检查，不是语言专家认证。仅检查既有13个失败lemma的本地英文资料、冻结76条的sourceRecords及4个短语的本地查询。未读取新的独立验证集，未改源代码、词典、测试、冻结参考或IPA，未联网。完整机器清单与8次实际lookup结果在任务专用`.test-tools/v0340-audit/frame-inventory.json`、`frame-phrase-queries.json`，保留词条/义项下标、英文ID、所有竞争框架、源记录身份、显示层级及资产SHA。

## 完整竞争数：英文框架不能只看已翻译的子集

只作大小写/空白正规化的**完整定义相等**比较，并要求同lemma、同POS、显式PWN sourceSynset。表中为“该框架英文义项数 / 至少有一条精确中文PWN关联的英文义项数”；同一义项可属于多个框架。英文EWN ID不自动等于PWN编号，不按中文相似度关联。Simple没有frames字段内容不代表它的用法不存在。

| lemma | Somebody ----s to INFINITIVE | Somebody ----s that CLAUSE | Somebody ----s something | 完整直接宾语家族 |
|---|---:|---:|---:|---:|
| run | 1 / 1 | 0 / 0 | 15 / 8 | 19 / 11 |
| learn | 1 / 1 | 2 / 2 | 4 / 4 | 5 / 5 |
| record | 0 / 0 | 1 / 0 | 3 / 2 | 4 / 2 |
| use | 1 / 0 | 0 / 0 | 5 / 2 | 5 / 2 |
| hold | 1 / 1 | 3 / 1 | 19 / 9 | 31 / 15 |
| lead | 0 / 0 | 0 / 0 | 7 / 4 | 10 / 5 |
| bank | 0 / 0 | 0 / 0 | 5 / 2 | 5 / 2 |
| present | 1 / 1 | 0 / 0 | 7 / 2 | 12 / 5 |
| wind | 0 / 0 | 0 / 0 | 4 / 2 | 5 / 2 |
| to | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| train | 0 / 0 | 0 / 0 | 4 / 2 | 8 / 6 |
| can | 0 / 0 | 0 / 0 | 1 / 0 | 2 / 1 |
| need | 0 / 0 | 0 / 0 | 2 / 1 | 3 / 2 |

最后一列额外涵盖Somebody/Something主体、somebody/something宾语及其PP/双宾语/形容词/to-infinitive尾部，按英文义项去重，未因本文只举某一个表面结构而漏掉竞争。

三个框架共有83个不同EWN义项参与，direct-object共76个义项成员；Simple的显式frames为0。完整竞争清单已经保留，未删除未映射、专门或限定义。direct-object对多数词有多义竞争，不能用它直接选run管理、hold抓持/预留、present提交或wind上发条。can虽表面只有一个EWN direct-object，也不是全来源唯一，见下方Simple竞争义。

## to-INFINITIVE 与 that-CLAUSE 的全部候选

| lemma / 框架 | 英文义项与原定义 | 精确中文PWN身份 / 范围 |
|---|---|---|
| run / to-INFINITIVE | `oewn-run__2.42.01..`<br>have a tendency or disposition to do or be something; be inclined | 02719399-v：倾向；易于；走向；趋向；tags=无；tier=core |
| learn / to-INFINITIVE | `oewn-learn__2.31.00..`<br>gain knowledge or skills | 00597915-v：学会；tags=无；tier=core |
| learn / that-CLAUSE | `oewn-learn__2.31.01..`<br>get to know or become aware of, usually accidentally | 00598954-v：获悉；tags=无；tier=core |
| learn / that-CLAUSE | `oewn-learn__2.32.00..`<br>impart skills or knowledge to | 00829107-v：教；教导；教授；教育；教训；tags=nonstandard,dialectal；tier=special |
| record / that-CLAUSE | `oewn-record__2.32.00..`<br>make a record of; set down in permanent form | 无完整定义精确关联；不得从已翻译子集强选 |
| use / to-INFINITIVE | `oewn-use__2.41.03..`<br>habitually do something or be in a certain state or place (use only in the past tense) | 无完整定义精确关联；不得从已翻译子集强选 |
| hold / to-INFINITIVE | `oewn-hold__2.32.15..`<br>be in accord; be in agreement | 00805376-v：一致；同意；tags=无；tier=common |
| hold / that-CLAUSE | `oewn-hold__2.31.01..`<br>keep in mind or convey as a conviction or view | 无完整定义精确关联；不得从已翻译子集强选 |
| hold / that-CLAUSE | `oewn-hold__2.31.08..`<br>assert or affirm | 无完整定义精确关联；不得从已翻译子集强选 |
| hold / that-CLAUSE | `oewn-hold__2.32.15..`<br>be in accord; be in agreement | 00805376-v：一致；同意；tags=无；tier=common |
| present / to-INFINITIVE | `oewn-present__2.32.01..`<br>cause to come to know personally | 00901103-v：了解；介绍；认识；tags=无；tier=core |

- **use/used to：** EWN `oewn-use__2.41.03..`的完整定义为`habitually do something or be in a certain state or place (use only in the past tense)`；PWN `02370131-v`及汇编记录为`habitually do something (use only in the past tense)`。后者中文“惯常；曾经习惯”确已存在，但缺少获核验的EWN→PWN桥；定向检查`src`和`scripts`未发现已声明的ID映射。不能只取共同短语后宣称精确身份成立。英文“only in the past tense”只是自然语言限制，未结构化到frames；被动`was used to cycle coolant`与习惯`used to cycle`也必须区分。
- **learn that：** 两个英文义项均有精确PWN中文。新闻义`00598954-v`与教学义`00829107-v`竞争；后者中文来源带`nonstandard,dialectal`、实际在special层，而EWN本身没有这些限制标签。可保留普通新闻候选偏好，但不能静默删掉特殊来源后宣布唯一确定。
- **hold that：** 三个英文义项只有一个有完整精确中文关联。按“已翻译”的单一“一致；同意”选择，会漏掉观点/断言义；必须把另外两个未映射义项保留为阻断证据。
- **record that：** 唯一英文义为“make a record of; set down in permanent form”，但没有完整定义一致的中文PWN源记录。广义“录”或“记录”不能凭相似含义自动补成精确桥。
- **唯一框架仍不保证句法消歧：** run、learn、hold、present存在唯一且精确映射的to-INFINITIVE义，但框架不是完整语法解析器。例如`They run to catch the bus.`的to短语可作奔跑的目的状语，不能直接选“倾向”；该intransitive奔跑义也能带目的状语，即使其frames未列to-INFINITIVE。present的“介绍”to-INFINITIVE标注同样不能不审语法就套用。当前失败used-to无法借这些别词的成功映射得到身份授权。

## Simple 情态义必须计入竞争

`can`的Simple verb entry 0有6个情态义：能力、许可、请求、可能、不赞成/建议、偶发；tags为modal/intransitive，frames为空。entry 1另有4个及物义：装罐保存、停止项目、解雇、叫人闭嘴（最后一个含slang）。EWN只给保存和解雇两个实义动词框架，其中direct-object仅保存。`They can fish.`既可表达“会捕鱼”也可表达“把鱼装罐”；不能把缺少Simple框架当作排除情态义的证据，或用EWN唯一的保存框架覆盖“能够/可以”。已有PWN保存中文完整定义桥也未匹配。

本次83个EWN框架义项均未自身携带archaic/obsolete/historical标签；这不等于全部属于无限定现代用法。已查到的明确来源限制为learn教学义的nonstandard/dialectal，应从中文来源身份层继续保护，而非只过滤EWN tags。

## 实际短语证据

`WordDetails`没有顶层`phrases`；资料短语位于`detail.entries[*].phrases`，其元素只有word/definition/source，通常没有独立sense ID、PWN synset或中文桥。`DictionaryResult.phrases`是独立词典记录，保留来源及义项属性。`sourceEvidence()`当前仅遍历`result.entries`，不会自动把这些短语混入当前词的sourceRecords。

| 短语 | 既有实际查询结果 | 可用性边界 |
|---|---|---|
| bank on | exact lookup的dictionary entries=0、detail entries=0；bank的raw.phrases和detail短语均无此项 | bank的“依赖”中文候选确有`00688377-v`，但EWN定义为have faith or confidence in，PWN为have confidence or faith in，完整文本不相等；不能用on或近义倒装猜synset。 |
| test run | exact lookup的dictionary entries=0、detail entries=0；run短语中也无此项 | run noun的EWN测试义有完整定义与中文`00791078-n`，但明确同义词只有test/trial，没有test run；dry run/trial run不是许可自动替换的完整短语身份。 |
| criminal record | record实际raw.phrases中有4条该短语来源记录；exact lookup有5条dictionary entries、1条EWN detail entry | 可做精确来源链，见下；不需要猜义项编号。 |
| used to | used的raw.phrases有该项；detail短语有past-habit描述；exact lookup为1条dictionary entry、3条detail entries | Chinese CC-CEDICT逆向词条仅“惯／习以为常”、POS unknown、sourceSense=used to；exact detail同时有过去习惯和习惯于，不能将该中文短语绑定为过去习惯PWN。 |

`criminal record`的完整链：

1. 原句含连续的criminal record；`record` EWN noun sense `oewn-record__1.10.00..`明确列`synonyms=["criminal record"]`。
2. exact phrase的EWN sense `oewn-criminal_record__1.10.00..`与record该义的英文定义均为`a list of crimes for which an accused person has been previously convicted`。
3. `public/dictionary/v0313-c.json.gz`的criminal record/COW/PWN条目为noun，显式`sourceSynset=06490173-n`，同一完整英文定义及中文“前科；案底；犯罪记录”；冻结record候选也有相同PWN编号、POS、完整定义。
4. 因此可在保留各source ID/word/identity的前提下，把已有record对应候选向前投影；这是明确的同synset证据，不应复制短语来源覆盖单词来源，亦不引入IPA确认。精确词界、唯一短语/唯一候选、引用/标题/元语言、重复词、多个匹配短语以及特殊来源冲突仍需守卫。

`used to`的exact detail包括：Simple entry 0的过去事件/过去状态两义，Simple entry 1的accustomed义，EWN adj的in the habit of or adapted to及in the habit of doing something两义。不能只读used词条的简短related phrase便忽略exact phrase的竞争资料；`be/get used to`后还可能接名词或动名词。

## 建议实施边界

优先验证保守POS候选投影，并继续保留所有细义、来源身份及原IPA。细义选择必须另外满足完整英文定义桥、所有来源的竞争框架、特殊范围和真正语法槽；不要把Simple无frames当否定证据，也不要把to目的状语当补语。可独立评估criminal record这种已有完整短语链的通用匹配机制；used-to、bank on、test run当前不宜借近似定义或关键词补成精确来源规则。

本次实际验证：13个失败lemma、83个参与框架的EWN义项、76个direct-object成员；8次本地lookup；bank on/test run确无完整词条，criminal record/used to完整资料按上述竞争关系保留。此清点不构成新语义准确率或专家审校结果。
