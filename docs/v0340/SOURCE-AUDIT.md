# V0.3.40 来源独立复核：37 条失败与 12 条未决

本文件是主报告的定向来源审计附件，覆盖冻结失败37/37和未决12/12；其余27条由主报告覆盖。审核者为另一名开发助手，**不是独立语言专家认证**。没有修改生产代码、词典数据、测试或冻结参考；没有浏览器、网络、模型和音频调用。

依据：`independent-60.json`原句/参考、`frozen-results.json.gz`的after实际展示及全部sourceRecords、相应本地`public/word-details/*.json.gz`英文定义。旧`DEVELOPER-REVIEW.json`仅用于选择固定的37条false和12条null，不作为新的词义真值。JSON保存输入SHA、完整首义身份、所有其他候选、词形、POS、IPA和源记录指针。

## 分类口径与实数

D用于正确词性的中文义项已存在但同词性错误义项先显示；G用于系统没有POS断言、实际展示词性不适合原句的情况。这里G指系统未提取足够句法证据，原句往往已有清楚语法。错误展示词性不等于系统明确推断了错误POS，因此没有据此记E；正确lemma关系已经存在的情况不记F。A/B/C/H/I均需正面证据，不能凭默认错误或人类认为线索很强就推断。

| 类别（用户原定义） | 主因数量 / 37 | 涉及目标词 |
|---|---:|---|
| A. 词典缺少对应英文义项。 | 0 | — |
| B. 有英文义项但缺中文对应。 | 0 | — |
| C. 英文与中文来源关联错误。 | 0 | — |
| D. 有正确义项但展示顺序错误。 | 19 | bank、hold、lead、learn、present、record、run、to、use、wind |
| E. 词性判断错误。 | 0 | — |
| F. 词形还原错误。 | 0 | — |
| G. 语境语法证据不足。 | 18 | bank、can、lead、need、present、record、run、train、use、wind |
| H. 系统忽略已有强证据。 | 0 | — |
| I. 不确定回退逻辑误导用户。 | 0 | — |
| J. 当前样本无法可靠核对。 | 0 | — |

18条错误展示POS均没有`match.pos`或`candidatePOS`断言；19条展示POS正确但首义不适合。10条失败已带正确lemma/词形关系。9条失败至少含一个仅英文参考锚，但其他来源均有兼容中文；不是9条全源中文缺失。37条全部至少有兼容中文候选，其中I016/I025/I054/I056的语义宽窄或跨POS关联须单独复核。没有查证到必须按A/B/C/E/F/H/I归因的失败；这不外推为全词库无此类缺陷。

系统性位置：来源与候选多数已经存在 → 有限语法识别未涵盖名词修饰/实体主语/被动/倒装/插入短语 → 同POS细义没有可靠定位 → 普通默认首义继续显示。当前37条均未声称`senseMatched=true`，错误首义与错误确定匹配必须分开统计。词形链存在不能证明词义/读音已匹配。

## 37条失败逐项

表中序号为冻结概念遍历次序（core→common→special），不是浏览器点击次数或实际可见行号。E编号对应JSON的`sourceCatalog`，其原始source ID、sourceRecord/synset、完整identity与归档行/数组下标均保留。完整原句、其他候选、IPA和源定义在JSON逐行可查。

| ID / 词面 | 首义 → 目标中文 | 主因 / 次因 | 来源候选与证据 | 审核依据 |
|---|---|---|---|---|
| I002 run | 奔跑；跑；跑步 → 管理 | D / G | #3 core verb 操作；管理<br>E0001 | 复杂主语 her two daughters 与 clinic 宾语、预算决策支持管理；身体奔跑不能表达共同经营。 完整子句中的组织宾语和权责语义未形成有来源身份的匹配；管理候选已在第3位。 |
| I004 runs | 得分 → 流动 | G / D | #12 core verb 流；流动；流向；流进<br>E0008 | Rainwater 为主语，from gutter into basin 描述水沿通道运动；runs 同时有名词复数和动词三单资料。 run lemma、verb 三单关系与流动中文均已存在；系统没有形成 verb 语境POS，名词默认先显示。 |
| I005 run | 奔跑；跑；跑步 → 得分 | G / D | #21 core noun 得分<br>E0009 | batter、home plate、scored the winning run 共同限定棒球名词；不是跑步动作。 名词短语的修饰和 scored 宾语结构未被提取为POS证据；目标得分候选已存在。 |
| I006 run | 奔跑；跑；跑步 → 测试；试验 | G / D | #22 core noun 化验；检验；测试；试验<br>E0010 | second test run 是序数词+复合名词，作为 During 的宾语；prototype 的测试语境也支持此解释。 名词语法框架不足，默认奔跑动词压过测试名词；测试中文中的化验较窄，应保留原来源而非当自然译文全盘认证。 |
| I007 run | 奔跑；跑；跑步 → 执行；运行 | D / G | #16 core verb 执行；运行；运转<br>E0011 | will not 后为动词，run the diagnostic 指执行诊断流程；否定不把该词本身改成相反词义。 candidatePOS 已为 verb，未选择执行程序义；OCR Thc 不妨碍该局部动词框架，仍缺少可核验的细义关联。 |
| I010 learned | 习得 → 得知 | D / G | #3 core verb 得知<br>E0013 | from the morning bulletin 表信息来源，that-clause 表所得消息；不是技能习得。 learn lemma和过去式资料正确，candidatePOS=verb；既有紧邻that框架不能越过from短语，此处是框架覆盖限制。 |
| I016 record | 最高纪录 → 录；记录 | G / D | #35 common verb 录；#37 common verb 记录<br>E0022, E0023 | At noon 之后为命令，in the paper log 明确书面记录；最高纪录名词不适合。 Simple参考只有英文，但其他来源的 make a record of / 录 和中文记录动词已存在；书面专门义与这些较广义之间不能伪造精确sourceIdentity。 |
| I017 record | 最高纪录 → 唱片 | D / G | #19 common noun 唱片<br>E0026 | jazz record、scratch、needle jump 限定唱片；最高成绩不是本义。 唱片的相同中文和源定义已有，位于common层第19项；问题不是缺少中文。 |
| I019 record | 最高纪录 → 犯罪记录 | D / G | #16 common noun 前科；案底；犯罪记录<br>E0027 | no criminal record 指法院确认没有犯罪记录；和极端成绩义不同。 有前科synset和中文，当前首义未使用该复合名词语义。 |
| I022 use | 用, 使用, 应用 → 作用；功能 | G / D | #2 core noun 作用；功能；机能<br>E0030 | What practical use ... have 是名词性疑问宾语，practical修饰use；不是使用动作动词。 功能中文候选第2项已存在，但未产生noun语境POS。 |
| I023 use | 作用；功能；机能 → 使用 | D / G | #30 common noun 用<br>E0032 | The use of pesticides 中 use of 是行为名词；功能定义 what something is used for 不能替代。 系统noun与noun读音已匹配，但 senseMatched=false；正确act-of-using身份在第30项，展示代表词为用，附属源中文为使用。 |
| I024 used | 使用的；应用的 → 曾经习惯；惯常 | G / D | #26 common verb 惯常；曾经习惯<br>E0034 | used to cycle + 过去时间界线表示已往习惯；used不是此处的属性形容词。 used→use过去/分词关系完整，缺少used to构式POS和义项选择；非F词形丢失。 |
| I025 used | 使用的；应用的 → 被利用的；利用 | G / D | #3 common adj 被利用的；#4 common adj 被利用的；#15 common verb 使用；利用；运用<br>E0037, E0038, E0039, E0040 | refused to be used as unpaid labour by ... 是带by施事的被动；利用含义有清楚语境，是否用动词或结果状态标签可讨论。 精确Simple虐用动词只有英文参考，但被利用的/of persons; taken advantage of形容词及利用动词均存在。跨POS与宽窄关系待核验，不能因参考缺中文断言全源B。 |
| I027 held | 使保持某状态；保持；维持 → 拿 | D / G | #60 common verb 拿<br>E0041 | held a cup with both hands 为实体抓持；保持某状态虽近义范围大但不足以表达此句。 held→hold关系和拿/to grasp均在，未定位抓持候选；无需补造lemma。 |
| I029 holds | 使保持某状态；保持；维持 → 容纳；能装 | D / G | #51 common verb 包含；容纳；能装<br>E0044 | lecture hall 为容量主体，two hundred people 是容量数量；不是使某物保持状态。 holds已关联hold和verb三单；容量源定义和中文在common第51项。 |
| I030 hold | 使保持某状态；保持；维持 → 屏住呼吸 | D / G | #63 common verb 屏住呼吸<br>E0045 | Do not hold your breath 是否定命令；breath作为hold宾语提供固定搭配证据。 屏住呼吸候选第63项已有；不能只把do not识别为动词而把保持状态当精确句义。 |
| I031 hold | 使保持某状态；保持；维持 → 预订；预约 | D / G | #54 common verb 预定；预约；预订<br>E0046 | Could you ... seats for the family 是礼貌请求预留座位；arriving on Friday交代预留对象。 candidatePOS=verb但预留候选未优先；具体hold+seats需要有界构式和来源定义，不应无限推广object关键词。 |
| I034 lead | 领先 → 铅 | D / G | #2 core noun 铅<br>E0048 | laboratory、traces of、ceramic glaze 描述物质检出；不是竞赛领先。 金属铅来源已是第2项；无上下文读音绑定，不能据铅存在就声称lead已按/led/发音。 |
| I035 led | 发光二极管 → 主导；率领 | G / D | #8 core verb 主导；带领；引导；率领<br>E0051 | Reva led the committee that negotiated... 为过去时动词；不是发光二极管。 led→lead过去/分词关系已存在，复杂前置短语/专名主体未形成verbPOS；不是F缺词形。 |
| I036 lead | 领先 → 线索 | D / G | #3 core noun 循路而行；线索；追踪<br>E0053 | receipt gave the detective a new lead 是帮助破案的信息线索；不是领先优势。 目标线索第3项存在，源中文兼有循路而行/追踪，中文精确表达自然度另需审校。 |
| I039 bank | 岸；河边 → 银行 | D / G | #2 core noun 存放款金融机构；银行<br>E0055 | rejected the loan、repayment plan 均支持金融机构；不是河岸。 银行义第2项已存在；单靠普通顺序不能表现当前语境。 |
| I041 bank | 倾斜飞行；带坡度转弯 → 存款；把钱存入银行 | D / G | #8 common verb 存款；把存入银行；把钱存入银行<br>E0058 | We bank the weekend takings 每周例行存入营业收入；不是飞机侧倾。 candidatePOS=verb；同POS存款身份第8项未优先。 |
| I042 bank | 倾斜飞行；带坡度转弯 → 依赖；信赖 | D / G | #9 common verb 依赖；依靠；信任；信赖<br>E0061 | bank on Mira to ... 以及从未忘带钥匙的解释支持依赖固定搭配；不是侧倾。 candidatePOS=verb；bank on搭配及信任中文已有，但句义没有被来源锚定。 |
| I043 banks | 岸；河边 → 倾斜飞行 | G / D | #3 core verb 倾斜飞行；带坡度转弯<br>E0060 | aircraft为主语，sharply to the left、runway限定飞机转弯；banks为动词三单。 banks→bank和noun/verb形态分支都有，未形成verbPOS，河岸名词先显示；不属于F。 |
| I045 present | 当今；现在；目前 → 礼物 | D / G | #2 core noun 礼物<br>E0062 | a present for the retiring nurse 是赠予物，inside the parcel定位实体；不是现在这段时间。 礼物第2项已有；倒装句不等于来源缺失。 |
| I046 present | 当今；现在；目前 → 出席的；在场的 | G / D | #10 core adj 出席的；在场的<br>E0065 | must be present + when verdict read 是表语形容词，主语是人；不是时间名词。 形容词候选第10项已有，must be的表语POS未传入上下文选择。 |
| I048 present | 展出；展示；展览；演示；示范 → 呈递；提交 | D / G | #2 core verb 呈递；提交；提出<br>E0066 | present a passport at registration desk 为凭证呈递；演示给感兴趣观众的定义范围不同。 candidatePOS=verb，hand over formally第2项已有；中文展示相似不能证明跨synset同义。 |
| I052 wind | 卷绕；弯曲；盘绕 → 上发条 | D / G | #10 common verb 上发条<br>E0069 | wind the kitchen timer 为机械装置上发条；不是道路延伸弯曲。 candidatePOS=verb但机械spring定义第10项未优先；wind动词多种不同发音/用义不能一并确认。 |
| I053 winds | 气流；风 → 弯曲；盘绕 | G / D | #3 core verb 卷绕；弯曲；盘绕<br>E0071 | road为主语，between fields and quarry描述道路走向；winds为动词三单。 winds→wind双POS形态完整，目标曲折延伸义第3项在；系统没有verb上下文POS。 |
| I054 Wind | 气流；风 → 缠绕；绕 | G / D | #20 common verb 缠绕；#24 common verb 缠绕<br>E0074, E0075 | 句首Wind+the cable+around reel为及物命令；不是移动空气名词。 Simple wrapping参考只有英文，但中文维基缠绕动词独立源记录、CC-CEDICT绕/缠绕已存在；不可误并到extend-in-curves synset。 |
| I055 wound | 伤口；伤害；损伤；损害 → 上发条 | G / D | #19 common verb 上发条<br>E0069 | Grandfather wound the pocket watch 是wind过去式；之后placed动作时间顺序也支持动词。 wound→wind及过去分词关系已有，伤口同形词抢在机械上发条前；正确同形读音仍未绑定。 |
| I056 Wind | 气流；风 → 缠绕／上发条 | G / D | #17 common verb 上发条；#20 common verb 缠绕；#24 common verb 缠绕<br>E0069, E0074, E0075 | Wind it. 的祈使及物结构足够确定verb，it没有指代内容，不能唯一确定缠绕或上发条。 风名词首义仍不适合，即使合理保留多个动词义；两个方向均有中文候选。 |
| I062 to | 给 → 到 | D / G | #2 core prep 到<br>E0078 | walked to the loading bay是移动终点；不是表示间接宾语的给。 英文Simple参考无中文不代表到缺失；同POS到/in the direction of, and arriving at就在第2项。 |
| I065 train | 培养；培训；训练 → 列车；火车 | G / D | #4 core noun 列车；火车；#24 common noun 火车<br>E0080, E0081, E0082, E0083 | The overnight train为名词短语，stopped at station支持轨道车辆；培训动词不适合。 多源火车中文及04468005-n在第4项；默认人工投影train-teach不能代替当前noun。 |
| I067 train | 培养；培训；训练 → 列车；火车 | G / D | #4 core noun 列车；火车；#24 common noun 火车<br>E0080, E0081, E0082, E0083 | Thc train arrives at platform six中Thc为轻微OCR噪声；arrives和platform仍支持列车名词。 和I065同一列车源证据已在第4项；OCR噪声增加识别风险但不是词典缺失。 |
| I070 can | 听头；罐头；马口铁器 → 可以 | G / D | #18 common verb 能<br>E0086, E0087 | written rules ... can enter 表许可；不是容器名词，能力和许可也不能无条件合并。 可以/may的独立wikt身份已存在，投影代表text为能，且能力为另一个身份；未形成modal verb上下文POS。 |
| I075 need | 必要；要；要求；需；需求；需要 → 需求 | G / D | #27 common noun 需求；#28 common noun 需求<br>E0097, E0098 | There is an urgent need for blankets为存在句名词短语，urgent修饰need；动词标签与结构不符。 需求/something required及A requirement for something都存在；形容词urgent使已有紧邻there is a noun框架未覆盖。 |

## 12条未决及争议

| ID / 词面 | 未决类型 | 审核依据与边界 |
|---|---|---|
| I008 Run | isolated-command | Run!能确定祈使动词；没有对象/场景，奔跑、逃跑乃至启动某物的省略命令不能唯一核对。 奔跑是合理候选，但不能把默认第一项计作已确认正确。 |
| I014 learned | incomplete-complement | What she learned was...缺少was之后的内容，可引出习得知识、得知消息或记忆材料。 learn过去式链接存在；POS清楚而细义不足。 |
| I020 Record | fragment-pos-and-sense | Record...既可能是标题名词又可能是未完命令。 纸面记录、音像记录和成绩都不能据一个词唯一筛选；英文参考无中文不等于全源缺中文。 |
| I032 Hold | fragment-pos-and-sense | Hold...可为命令，也可为货舱等名词标签。 保持状态只是合法候选之一，缺宾语不能据此判首义对错。 |
| I038 Lead | fragment-homograph | Lead...可以是引导命令、铅标签、领先或线索名词。 POS和/led/、/liːd/均无可靠语境绑定，不能据字形确定。 |
| I044 Bank | fragment-pos-and-sense | Bank...可能指金融机构、河岸或动词。 默认河岸不能单凭残词判为对错。 |
| I050 present | fragment-pos-and-sense | The present...可以是礼物/现在名词，也可继续为present+名词。 the提供部分名词性提示但不足排除后续形容词结构。 |
| I068 Train | fragment-pos-and-sense | Train...可以是列车名词或训练命令。 两种含义均有其他来源中文，保留未决不表示中文数据缺失。 |
| I071 can | chinese-naturalness-dispute | 英文容器身份和noun都吻合tomato soup can；听头、马口铁器等首组中文是否能自然明确表达空罐需语言审校。 其他来源金属容器、罐头候选存在；不能把英文身份正确自动升级为中文质量通过。 |
| I072 Can | fragment-modal-vs-container | Can...缺少补语，可为容器标签或未完情态句。 能力/许可/容器均有中文；cannot和could扩展不能代替can当前句身份。 |
| I074 need | evaluation-unit-dispute | need not的否定贡献来自not，词条need本身仍表达必要或义务；gold把整构式解释为absence of obligation。 不修改gold；先冻结评价单位为词义或整构式再复核，不能因need中文未含不字就判错。 |
| I076 Need | fragment-pos-and-sense | Need...可为需求名词、词汇动词或情态结构开头。 来源中需求、需要、义务定义均存在，但缺结构补语。 |

## 可修复方向与风险

1. 18条跨POS失败首先缺少有界语法槽：形容词修饰名词、实体主语谓语、被动/used to、带前置短语的命令等。下方实跑证明仅删除异读音门槛使0/18首义变化；不能据此门槛宣称已定位这18条的直接修复。后续再评估词性偏好与IPA分离，并保留标题、引用、专名、残句、多次出现和多候选保护；POS偏好不能充当唯一细义确认。
2. 细义需完整源定义或已证实构式约束。learn插入from、used to、hold breath、bank on值得做受限证据实验；不要用几个对象关键词或新的万能分数推断所有场景。正确候选在第2位与第63位都可能失败，不能用候选存在替代首义验收。
3. 默认展示与已确认句义继续分离；只有已定位的来源中文才能优先。不要按来源数、加载顺序、中文长度全局重排，也不能删除合法候选。当前证据不足不证明现有UI误导，I类需要真实UI证据才归因。
4. 来源身份关系需保守：record书面参考与较广义录，used的被利用的形容词与被动动词，wind缠绕与道路曲折不能因中文相似合并。can的ability与permission是不同wikt身份；保留source ID和未决关系。
5. I071中文自然度与I074评价单位需独立人工复核。不能改gold后再报告提升，也不能将未决或合理弃答计为首义通过。

影响来源包括WordNet-COW/PWN、CC-CEDICT与PWN对齐、English/Chinese Wiktionary（Kaikki）及既有Koreader许可汇编；本审计只读现有授权本地证据，没有采集新词典或判断新的分发授权。

## 验证边界

已实际核对49个固定ID覆盖、37/12数量、10类总和、18个错误展示POS均无POS断言、词形链及所有目标候选的sourceRecords数组追溯。逐例人工开发复核后仍维持37不适合/12未决，不改变原27条。静态验证不等于实时浏览器、真实音频或语言专家审校。主任务负责当前代码测试、全76重新运行和真实词卡验收。

## 机制级复核：G18不是异读音门槛丢弃POS

在未改生产源文件的情况下，用Vite内存transform插入观测点，并运行“仅把第148行门槛改为`if (!group)`”的反事实版本。两个版本均对18条冻结输出逐字段断言，运行前后相关源文件SHA一致；中间件服务在finally关闭，没有浏览器或HTTP监听。源快照SHA与依赖SHA保留在JSON。

**实际结果：18/18的局部`pos`均为undefined；已推断POS被IPA门槛丢弃为0/18；只删门槛后首义变化0/18。** 18条均已有正确POS的core组，所以不是数据没有该词性。第147行`group`为假是因为`pos`尚未产生，不能解读为词典没有该词性组。词形、来源和主因分类D19/G18保持不变。

代码位置（本次SHA对应）：`src/contextual-match.ts:20`主语/模式声明，`:105`命令和名词槽，`:114`pastObject，`:145`分词验证，`:146`计算POS，`:148`返回门槛。`perfect`只覆盖already/just/never/ever；本18条没有任何一条因perfect-adverb命中后被门槛丢弃。

| 机制子组 | 条数 | ID |
|---|---:|---|
| M01 带修饰语或复合词的名词槽未覆盖 | 5 | I005, I006, I022, I065, I075 |
| M02 实体主语的动词三单槽未覆盖 | 3 | I004, I043, I053 |
| M03 词汇或专名主语的过去时槽未覆盖 | 2 | I035, I055 |
| M04 裸祈使或带前置状语的祈使槽未覆盖 | 3 | I016, I054, I056 |
| M05 used to构式未覆盖 | 1 | I024 |
| M06 被动be+过去分词槽未覆盖 | 1 | I025 |
| M07 系词后的形容词槽未覆盖 | 1 | I046 |
| M08 OCR限定词与开放谓语槽未覆盖 | 1 | I067 |
| M09 目标词本身为情态动词的槽未覆盖 | 1 | I070 |

| ID | 实际prefix／关键槽 | 直接失败机制 |
|---|---|---|
| I004 | `Rainwater `；真值：无POS槽为true；rawPOS=null | M02 Rainwater不是限定的代词主语；runs只有三单/复数资料，没有past。isBase=false、pastObject=false；不存在识别NP主语+三单谓语的分支。 |
| I005 | `The batter slid safely across home plate and scored the winning `；真值：无POS槽为true；rawPOS=null | M01 完整prefix为The batter ... scored the winning；determiner要求prefix仅为一个限定词，after仅句号也不符nominalTail。 |
| I006 | `During the second test `；真值：无POS槽为true；rawPOS=null | M01 prefix为During the second test，包含介词、序数和名词修饰语，不符锚定determiner；after从逗号开始，不符nominalTail。 |
| I016 | `At noon, `；真值：directObject；rawPOS=null | M04 prefix为At noon,；explicitCommand仅接受please/do not/don’t，directObject虽为true，但无过去式证据，不会形成pastObject。 |
| I022 | `What practical `；真值：无POS槽为true；rawPOS=null | M01 prefix为What practical，疑问限定词加形容词不在determiner模式；after为does，不在nominalTail。 |
| I024 | `My aunt `；真值：verifiedPast；rawPOS=null | M05 verifiedPast=true，但prefix为My aunt，非严格代词主语；suffix为to cycle而非直接/方向宾语。没有used to专用语法槽。 |
| I025 | `She refused to be `；真值：verifiedPast；rawPOS=null | M06 prefix为She refused to be，不是have/has/had完美式；suffix为as unpaid labour而非限定词宾语。虽有过去/分词资料，verifiedParticiple须先命中完美式，因此为false。 |
| I035 | `During the merger, Reva `；真值：verifiedPast, directObject；rawPOS=null | M03 verifiedPast=true、directObject=true，但During the merger, Reva不是严格代词主语；pastObject=false。contextualFrame也未找到that补语框架。 |
| I043 | `The aircraft `；真值：无POS槽为true；rawPOS=null | M02 prefix为The aircraft，虽有bank的verb三单关系，但没有实体NP主语+三单谓语槽。 |
| I046 | `Every juror must be `；真值：无POS槽为true；rawPOS=null | M07 prefix为Every juror must be；不是辅助词后直接接实义动词。最终pos表达式只产verb/noun，没有系词表语adj分支。 |
| I053 | `The mountain road `；真值：无POS槽为true；rawPOS=null | M02 prefix为The mountain road；wind的noun复数与verb三单关系都保留，但没有NP主语+三单的消歧槽。 |
| I054 | `(empty)`；真值：directObject；rawPOS=null | M04 prefix为空；explicitCommand不接受空prefix。directObject=true不足以独立形成谓语，裸祈使未覆盖。 |
| I055 | `Grandfather `；真值：verifiedPast, directObject；rawPOS=null | M03 verifiedPast=true、directObject=true；Grandfather不是限定代词。contextualFrame可考察专名过去式，但suffix不是它唯一支持的finiteThat，故也无frame。 |
| I056 | `(empty)`；真值：无POS槽为true；rawPOS=null | M04 prefix为空且it不是directObject中的限定词；explicitCommand=false。即使增加verb偏好也必须保留缠绕/上发条歧义。 |
| I065 | `The overnight `；真值：无POS槽为true；rawPOS=null | M01 The overnight不是仅限定词的prefix；after以stopped开始，也不在nominalTail。仅删一个形容词限制仍不足覆盖该名词主语。 |
| I067 | `Thc `；真值：无POS槽为true；rawPOS=null | M08 Thc不在限定词集合；after以arrives开始，也不在nominalTail。存在两个独立未满足条件，不能仅加Thc拼写特例称修好。 |
| I070 | `The written rules say visitors `；真值：无POS槽为true；rawPOS=null | M09 目标can之前是The written rules say visitors；isBase只识别目标词之前的代词+modal，并不把目标can自身识别为modal。 |
| I075 | `There is an urgent `；真值：无POS槽为true；rawPOS=null | M01 prefix为There is an urgent；existentialNoun仅接受there is an后立即接目标词，urgent使它失败。suffix for本来满足存在句尾部要求。 |

### 22条额外只读风险探针

这些是开发诊断探针，不是新的真值集、不是V0.3.42独立集，也未修改原76条期望。表中“变化”仅指反事实门槛版本；所有新POS偏好仍`senseMatched=false`，不能计作错误确定匹配或语义修复成功。

| 探针 | 句子与目标 | 门槛反事实首义 | 证据与边界 |
|---|---|---|
| P01 explicit-command-preservation | Please can the vegetables before winter.（can） | 听头；罐头；马口铁器 → 能够；POS改善不等于细义改善，所升首义仍不符合句义。 | Verb preserve in cans; modal ability is not the intended sense. |
| P02 explicit-command-finance-with-causal-clause | Please bank the takings because the cashier is absent.（bank） | 岸；河边 → 倾斜飞行；带坡度转弯；POS改善不等于细义改善，所升首义仍不符合句义。 | Verb deposit money; flight tip-laterally is wrong. |
| P03 nominal-technical-complement | The train of gears is broken.（train） | 培养；培训；训练 → 列车；火车；POS改善不等于细义改善，所升首义仍不符合句义。 | Noun transmission mechanism; rail vehicle would be wrong fine sense. |
| P04 nominal-polysemy | The run of performances ended early.（run） | 奔跑；跑；跑步 → 得分；POS改善不等于细义改善，所升首义仍不符合句义。 | Noun series of performances; baseball score would be wrong. |
| P05 quoted-command-title | "Please bank the money" is the title of the poster.（bank） | 首义不变；引号使现有锚定prefix不匹配；这不是全局quoted早退。拓宽槽时须保留明确引用保护。 | Quoted title; do not assert sentence POS or fine sense from embedded imperative. |
| P06 quoted-target | Please "bank" the receipt before leaving.（bank） | 首义不变；引号使现有锚定prefix不匹配；这不是全局quoted早退。拓宽槽时须保留明确引用保护。 | Quoted metalinguistic token; retain uncertainty. |
| P07 unquoted-metalinguistic-warning | Do not can was the warning printed on the machine.（can） | 听头；罐头；马口铁器 → 能够；instruction/warning不在命名词集合，新增verb断言与读音绑定；这类无引号/丢样式元语言文本应保守。 | Metalinguistic mention of an instruction after OCR/typesetting lost quotes; not a normal live canning command. |
| P08 unquoted-metalinguistic-instruction | Please bank is an instruction printed on the card.（bank） | 岸；河边 → 倾斜飞行；带坡度转弯；instruction/warning不在命名词集合，新增verb断言与读音绑定；这类无引号/丢样式元语言文本应保守。 | The words Please bank are being mentioned, not a live request; no fine sense follows. |
| P09 causal-prefix-command | Because it was late, please bank the takings.（bank） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Verb deposit; fronted because clause is outside current explicit-command slot. |
| P10 relative-causal-noun | The bank that closed because of flooding was reopened.（bank） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Noun institution; relative clause should not become verb evidence. |
| P11 determiner-after-that | I need that record for the interview.（record） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | That is a determiner, record is noun. |
| P12 that-clause-noun | She said that can was empty.（can） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Can is container noun in embedded clause; that introduces a noun clause/determiner ambiguity without verb evidence. |
| P13 that-record-adjective | We learned that record sales had fallen.（record） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Record is adjective modifying sales; that is not a mandatory news-complement frame for record. |
| P14 verb-complement-infinitive | I need to train the new staff.（train） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Train is verb in infinitival complement; dropping final gate cannot create a missing to-frame. |
| P15 verb-complement-infinitive | We want to record the temperature in the log.（record） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Record is verb in infinitival complement. |
| P16 causative-noun-before-bare-infinitive | The committee made the train stop here.（train） | 首义不变；当前rawPOS为空；仅删门槛不会产生缺失语法槽。 | Train is noun object of made, stop is bare infinitive; do not treat all verb complements as verbs. |
| P17 have-lexical-just-adjective | They have just cause to complain.（cause） | 首义不变；isPerfect=true错误把have just看作完成式，但没有core verb组，现有group检查挡回；不是门槛删除造成的新错。 | Have is possession and just is adjective; cause is noun. |
| P18 perfect-unlisted-adverb | They have recently trained the staff.（trained） | 首义不变；recently不在perfect/extendedPerfect的有限副词集合，rawPOS仍为空。 | Trained is participle; recently is not among current short perfect-adverb patterns. |
| P19 explicit-command-control | Do not bank the aircraft until the instructor signals.（bank） | 岸；河边 → 倾斜飞行；带坡度转弯；aviation细义与本句相容，只是单个对照，不能推广为所有bank命令。 | Verb aviation; a source-supported fine sense may fit but POS alone does not prove it. |
| P20 nominal-control | The can of soup is empty.（can） | 首义不变；首义相同但新增noun/reading断言，单词音标存在不能等同唯一细义确认。 | Noun container; correct nominal prefix control. |
| P21 naming-suffix-control | Please bank is the title of the card.（bank） | 首义不变；现有命名或重复目标早退仍生效。 | NamesCurrentClause/whole suffix naming protection should keep uncertainty. |
| P22 repeated-quoted-control | Please bank, because "bank" is the name of the software.（bank） | 首义不变；现有命名或重复目标早退仍生效。 | Repeated target and quotation; localContext must reject single-occurrence inference. |

尤其需保护：P02的`singleClause=true`只是标点检查，仍含because因果从句；不能把该变量当真正单一语法子句认证。P11–P13显示that后可以是限定词/形容词名词组，P16显示made后train是名词宾语、stop才是补语动词；用“在某动词后面”来整体推POS会误判。P05/P06现有锚定模式因引号未命中，若新增更宽松的NP/祈使模式必须显式重测。

反事实还暴露一个独立风险：例如P02的读音证据家族为银行金融服务/存款，而被提升的中文首义为飞机侧倾；同POS的读音绑定不能给另一个义项背书。P01同样有装罐的读音家族而显示能力义。POS、首义、细义身份与IPA应分别验收，不能只让它们共享一个开关。

最初探针因Vite默认缓存尝试更新项目依赖缓存而被权限拒绝，未形成结果；改为本任务`/tmp` cacheDir并关闭依赖发现后完成上述两版探针。未改生产源文件。追溯脚本和原始轨迹位于任务专用`.test-tools/v0340-audit/`，JSON内嵌全部对照和SHA。
