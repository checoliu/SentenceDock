# 76条逐项审计索引

全部17项字段、完整源身份/中文/英文定义/IPA/其他候选与语义关联见AUDIT-76.json.gz。SOURCE-AUDIT.json对37失败及12未决另有独立开发助手复核。不是专家认证。

|ID|原句／点击词|展示POS／合理POS|实际首义|适合性|主要根因|审核说明|
|---|---|---|---|---|---|---|
|I001|Yesterday, Nia ran across the courtyard to catch the departing shuttle. / ran|verb / verb|奔跑；跑；跑步|True|None|身体奔跑，与合法运动义相符。|
|I002|Although the founder lives abroad and visits only in spring, her two daughters run the small coastal clinic together and decide how its budget is spent. / run|verb / verb|奔跑；跑；跑步|False|D|完整子句中的组织宾语和权责语义未形成有来源身份的匹配；管理候选已在第3位。|
|I003|Before copying the archive, run the checksum program on every file. / run|verb / verb|执行；运行；运转|True|None|checksum program 明确计算机执行；既有精确来源规则有效。|
|I004|Rainwater runs from the cracked gutter into a stone basin. / runs|noun / verb|得分|False|G|run lemma、verb 三单关系与流动中文均已存在；系统没有形成 verb 语境POS，名词默认先显示。|
|I005|The batter slid safely across home plate and scored the winning run. / run|verb / noun|奔跑；跑；跑步|False|G|名词短语的修饰和 scored 宾语结构未被提取为POS证据；目标得分候选已存在。|
|I006|During the second test run, the prototype stopped before reaching full pressure. / run|verb / noun|奔跑；跑；跑步|False|G|名词语法框架不足，默认奔跑动词压过测试名词；测试中文中的化验较窄，应保留原来源而非当自然译文全盘认证。|
|I007|Thc technician will not run the diagnostic until the cover is locked. / run|verb / verb|奔跑；跑；跑步|False|D|candidatePOS 已为 verb，未选择执行程序义；OCR Thc 不妨碍该局部动词框架，仍缺少可核验的细义关联。|
|I008|Run! / Run|verb / verb|奔跑；跑；跑步|None|J|奔跑是合理候选，但不能把默认第一项计作已确认正确。|
|I009|By the end of the workshop, Tomas had learned how to repair a bicycle brake. / learned|verb / verb|习得|True|None|had learned how 表习得技能，现有习得可接受。|
|I010|We learned from the morning bulletin that the bridge had reopened. / learned|verb / verb|习得|False|D|learn lemma和过去式资料正确，candidatePOS=verb；既有紧邻that框架不能越过from短语，此处是框架覆盖限制。|
|I011|For the recital, Asha learnt all twelve lines by heart. / learnt|verb / verb|学；学习；学会；背出；记住；记忆|True|None|by heart 与原始 commit to memory 对应，中文中记住等义保留。|
|I012|The learned historian answered questions about three ancient writing systems. / learned|adj / adj|博学的；有学问的；知识渊博的；饱学的|True|None|learned 修饰 historian，博学形容词符合来源。|
|I013|Children learn from failed attempts when adults let them try again. / learn|verb / verb|习得|True|None|从失败尝试习得经验，习得为相容的宽泛核心义，不意味着唯一确认。|
|I014|What she learned was... / learned|verb / verb|习得|None|J|learn过去式链接存在；POS清楚而细义不足。|
|I015|Please record this voice message on the tablet so that our absent teammate can hear it. / record|verb / verb|记录|True|None|在平板记录声音，与 register electronically 直接相符。|
|I016|At noon, record the freezer temperature in the paper log beside the door. / record|noun / verb|最高纪录|False|G|Simple参考只有英文，但其他来源的 make a record of / 录 和中文记录动词已存在；书面专门义与这些较广义之间不能伪造精确sourceIdentity。|
|I017|A scratch on the old jazz record made the needle jump. / record|noun / noun|最高纪录|False|D|唱片的相同中文和源定义已有，位于common层第19项；问题不是缺少中文。|
|I018|Her leap of seven metres set a national record. / record|noun / noun|最高纪录|True|None|全国跳跃纪录符合 best performance 来源。|
|I019|The court confirmed that the applicant had no criminal record. / record|noun / noun|最高纪录|False|D|有前科synset和中文，当前首义未使用该复合名词语义。|
|I020|Record... / Record|noun / uncertain|最高纪录|None|J|纸面记录、音像记录和成绩都不能据一个词唯一筛选；英文参考无中文不等于全源缺中文。|
|I021|Use the wooden spoon to stir the soup gently. / Use|verb / verb|用, 使用, 应用|True|None|工具的使用动词与来源 To employ 相符。|
|I022|What practical use does this extra socket have? / use|verb / noun|用, 使用, 应用|False|G|功能中文候选第2项已存在，但未产生noun语境POS。|
|I023|The use of pesticides is forbidden inside the greenhouse. / use|noun / noun|作用；功能；机能|False|D|系统noun与noun读音已匹配，但 senseMatched=false；正确act-of-using身份在第30项，展示代表词为用，附属源中文为使用。|
|I024|My aunt used to cycle to the observatory before the new bus route opened. / used|adj / verb|使用的；应用的|False|G|used→use过去/分词关系完整，缺少used to构式POS和义项选择；非F词形丢失。|
|I025|She refused to be used as unpaid labour by the promoter. / used|adj / verb|使用的；应用的|False|G|精确Simple虐用动词只有英文参考，但被利用的/of persons; taken advantage of形容词及利用动词均存在。跨POS与宽窄关系待核验，不能因参考缺中文断言全源B。|
|I026|I did not use the spanner beside thc red toolbox. / use|verb / verb|用, 使用, 应用|True|None|did not use 工具仍是使用；否定作用于谓词，不要求把词义改为不用。|
|I027|The toddler held a warm cup with both hands. / held|verb / verb|使保持某状态；保持；维持|False|D|held→hold关系和拿/to grasp均在，未定位抓持候选；无需补造lemma。|
|I028|Hold still. / Hold|verb / verb|使保持某状态；保持；维持|True|None|Hold still 要求保持状态，当前义相符。|
|I029|The lecture hall holds two hundred people without using the balcony. / holds|verb / verb|使保持某状态；保持；维持|False|D|holds已关联hold和verb三单；容量源定义和中文在common第51项。|
|I030|Do not hold your breath while lifting the box. / hold|verb / verb|使保持某状态；保持；维持|False|D|屏住呼吸候选第63项已有；不能只把do not识别为动词而把保持状态当精确句义。|
|I031|Could you hold two front-row seats for the family arriving on Friday? / hold|verb / verb|使保持某状态；保持；维持|False|D|candidatePOS=verb但预留候选未优先；具体hold+seats需要有界构式和来源定义，不应无限推广object关键词。|
|I032|Hold... / Hold|verb / uncertain|使保持某状态；保持；维持|None|J|保持状态只是合法候选之一，缺宾语不能据此判首义对错。|
|I033|A volunteer will lead the visitors through the dim archive to the reading room. / lead|verb / verb|带领；引导；引路|True|None|带参观者经过档案室与 take somebody somewhere 相符，但系统未确认语义。|
|I034|The laboratory found traces of lead in the old ceramic glaze. / lead|noun / noun|领先|False|D|金属铅来源已是第2项；无上下文读音绑定，不能据铅存在就声称lead已按/led/发音。|
|I035|During the merger, Reva led the committee that negotiated with both suppliers. / led|noun / verb|发光二极管|False|G|led→lead过去/分词关系已存在，复杂前置短语/专名主体未形成verbPOS；不是F缺词形。|
|I036|A faded delivery receipt gave the detective a new lead. / lead|noun / noun|领先|False|D|目标线索第3项存在，源中文兼有循路而行/追踪，中文精确表达自然度另需审校。|
|I037|With one lap remaining, the cyclist had a lead of eight seconds. / lead|noun / noun|领先|True|None|eight seconds 为比赛领先，与现有来源相符。|
|I038|Lead... / Lead|noun / uncertain|领先|None|J|POS和/led/、/liːd/均无可靠语境绑定，不能据字形确定。|
|I039|The bank rejected the loan because the business had no repayment plan. / bank|noun / noun|岸；河边|False|D|银行义第2项已存在；单靠普通顺序不能表现当前语境。|
|I040|Otters rested on the muddy bank above the stream. / bank|noun / noun|岸；河边|True|None|溪边泥岸与 sloping land 来源相符。|
|I041|We bank the weekend takings every Monday morning. / bank|verb / verb|倾斜飞行；带坡度转弯|False|D|candidatePOS=verb；同POS存款身份第8项未优先。|
|I042|You can bank on Mira to bring the spare key; she has never forgotten it. / bank|verb / verb|倾斜飞行；带坡度转弯|False|D|candidatePOS=verb；bank on搭配及信任中文已有，但句义没有被来源锚定。|
|I043|The aircraft banks sharply to the left as it approaches the runway. / banks|noun / verb|岸；河边|False|G|banks→bank和noun/verb形态分支都有，未形成verbPOS，河岸名词先显示；不属于F。|
|I044|Bank. / Bank|noun / uncertain|岸；河边|None|J|默认河岸不能单凭残词判为对错。|
|I045|Inside the parcel was a present for the retiring nurse. / present|noun / noun|当今；现在；目前|False|D|礼物第2项已有；倒装句不等于来源缺失。|
|I046|Every juror must be present when the verdict is read aloud. / present|noun / adj|当今；现在；目前|False|G|形容词候选第10项已有，must be的表语POS未传入上下文选择。|
|I047|At present, the north entrance is closed for repairs. / present|noun / noun|当今；现在；目前|True|None|at present 与当前时间相符。|
|I048|Applicants must present an original passport at the registration desk. / present|verb / verb|展出；展示；展览；演示；示范|False|D|candidatePOS=verb，hand over formally第2项已有；中文展示相似不能证明跨synset同义。|
|I049|After the audience has examined the sealed samples and the lights have been lowered, the chemist will present the new fluorescence technique using a live demonstration rather than slides. / present|verb / verb|展出；展示；展览；演示；示范|True|None|向观众演示技术，与 give an exhibition 来源相符。|
|I050|The present... / present|noun / uncertain|当今；现在；目前|None|J|the提供部分名词性提示但不足排除后续形容词结构。|
|I051|A cold wind rattled the loose shutters throughout the night. / wind|noun / noun|气流；风|True|None|摇动百叶窗的风与气流名词相符。|
|I052|Remember to wind the kitchen timer before you start kneading. / wind|verb / verb|卷绕；弯曲；盘绕|False|D|candidatePOS=verb但机械spring定义第10项未优先；wind动词多种不同发音/用义不能一并确认。|
|I053|The mountain road winds between the terraced fields and the quarry. / winds|noun / verb|气流；风|False|G|winds→wind双POS形态完整，目标曲折延伸义第3项在；系统没有verb上下文POS。|
|I054|Wind the loose cable around the empty reel, keeping each loop flat. / Wind|noun / verb|气流；风|False|G|Simple wrapping参考只有英文，但中文维基缠绕动词独立源记录、CC-CEDICT绕/缠绕已存在；不可误并到extend-in-curves synset。|
|I055|Grandfather wound the pocket watch, then placed it beside the lamp. / wound|noun / verb|伤口；伤害；损伤；损害|False|G|wound→wind及过去分词关系已有，伤口同形词抢在机械上发条前；正确同形读音仍未绑定。|
|I056|Wind it. / Wind|noun / verb|气流；风|False|G|风名词首义仍不适合，即使合理保留多个动词义；两个方向均有中文候选。|
|I057|Tomorrow, Jo will read the hand-written invitation to her grandmother. / read|verb / verb|看；读；阅读|True|None|将来朗读邀请函与阅读义相符；读音另核对。|
|I058|Yesterday, I read the inscription beneath the bronze statue. / read|verb / verb|看；读；阅读|True|None|过去读铭文与阅读义相符；不能因此声称PCM经过人耳确认。|
|I059|Mina has read every page of the field manual twice. / read|verb / verb|看；读；阅读|True|None|完成态读手册与阅读义相符。|
|I060|I read beside the aquarium. / read|verb / verb|看；读；阅读|True|None|阅读义可相容，时态和读音仍歧义；不把读音不确定算作语义确定。|
|I061|The spare batteries are in the lower cabinet. / in|prep / prep|（表示位置）在…里面、在、于、在…部位上|True|None|柜内位置的介词释义可相容。|
|I062|The courier walked to the loading bay with two empty crates. / to|prep / prep|给|False|D|英文Simple参考无中文不代表到缺失；同POS到/in the direction of, and arriving at就在第2项。|
|I063|She checked the pressure gauge while the other engineer sealed the valve. / She|pron / pron|她。|True|None|she 主语代词为她，已修复义保持。|
|I064|Leave the blue folder with him until the audit ends. / him|pron / pron|他（he 的宾格）|True|None|with him 为宾格代词，原始来源与显示一致。|
|I065|The overnight train stopped briefly at the border station. / train|verb / noun|培养；培训；训练|False|G|多源火车中文及04468005-n在第4项；默认人工投影train-teach不能代替当前noun。|
|I066|We train new volunteers to use the rescue radio before their first shift. / train|verb / verb|培养；培训；训练|True|None|培训志愿者与现有动词来源相符。|
|I067|Thc train arrives at platform six in five minutes. / train|verb / noun|培养；培训；训练|False|G|和I065同一列车源证据已在第4项；OCR噪声增加识别风险但不是词典缺失。|
|I068|Train... / Train|verb / uncertain|培养；培训；训练|None|J|两种含义均有其他来源中文，保留未决不表示中文数据缺失。|
|I069|After months of practice, I can identify each bird by its call. / can|verb / verb|能够|True|None|练习后辨鸟的能力与能够相符。|
|I070|The written rules say visitors can enter the garden after sunrise. / can|noun / verb|听头；罐头；马口铁器|False|G|可以/may的独立wikt身份已存在，投影代表text为能，且能力为另一个身份；未形成modal verb上下文POS。|
|I071|An empty can of tomato soup rolled beneath the bench. / can|noun / noun|听头；罐头；马口铁器|None|J|其他来源金属容器、罐头候选存在；不能把英文身份正确自动升级为中文质量通过。|
|I072|Can... / Can|noun / uncertain|听头；罐头；马口铁器|None|J|能力/许可/容器均有中文；cannot和could扩展不能代替can当前句身份。|
|I073|These seedlings need clean water even when the room is cool. / need|verb / verb|必要；要；要求；需；需求；需要|True|None|植物需水与需要核心义相容。|
|I074|You need not unlock the rear gate; the delivery has been cancelled. / need|verb / verb|必要；要；要求；需；需求；需要|None|J|不修改gold；先冻结评价单位为词义或整构式再复核，不能因need中文未含不字就判错。|
|I075|There is an urgent need for blankets at the temporary shelter. / need|verb / noun|必要；要；要求；需；需求；需要|False|G|需求/something required及A requirement for something都存在；形容词urgent使已有紧邻there is a noun框架未覆盖。|
|I076|Need... / Need|verb / uncertain|必要；要；要求；需；需求；需要|None|J|来源中需求、需要、义务定义均存在，但缺结构补语。|
