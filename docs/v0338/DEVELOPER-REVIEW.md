# 76条独立构样的开发审核

primary implementation assistant; explicit developer judgments, not independent human language review

Compare sentence meaning and POS against complete licensed definitions and displayed Chinese. Category and first-meaning fit are separate. Source identity matches are coverage, not correctness. I071 wording and I074 evaluation scope explicitly unresolved. Neither abstention nor English-source presence counts as semantic success.

前后完全相同：{"n": 76, "categories": {"insufficient-evidence": 64, "reasonable-candidates": 11, "unverifiable": 1}, "firstMeaningFit": {"true": 27, "false": 37, "unresolved": 12}, "firstPOS": {"matches": 50, "mismatch": 18, "not-single-gold": 8}, "referenceAnchors": {"exact-identity": 73, "english-only": 24}, "changed": 0}

|ID|原句/词|实际首义|首义适合|分类|开发审核理由|
|---|---|---|---|---|---|
|I001|Yesterday, Nia ran across the courtyard to catch the departing shuttle. / ran|verb 奔跑；跑；跑步|True|insufficient-evidence|身体奔跑，与合法运动义相符。|
|I002|Although the founder lives abroad and visits only in spring, her two daughters run the small coastal clinic together and decide how its budget is spent. / run|verb 奔跑；跑；跑步|False|insufficient-evidence|管理诊所而非身体奔跑；复杂主语与组织宾语未被安全绑定。|
|I003|Before copying the archive, run the checksum program on every file. / run|verb 执行；运行；运转|True|insufficient-evidence|checksum program 明确计算机执行；既有精确来源规则有效。|
|I004|Rainwater runs from the cracked gutter into a stone basin. / runs|noun 得分|False|insufficient-evidence|雨水流动，首组却为棒球得分，词性及语义均不符。|
|I005|The batter slid safely across home plate and scored the winning run. / run|verb 奔跑；跑；跑步|False|insufficient-evidence|scored a run 是棒球名词，首组为跑步动词。|
|I006|During the second test run, the prototype stopped before reaching full pressure. / run|verb 奔跑；跑；跑步|False|insufficient-evidence|test run 为试运行名词，首组仍为跑步。|
|I007|Thc technician will not run the diagnostic until the cover is locked. / run|verb 奔跑；跑；跑步|False|insufficient-evidence|否定和OCR噪声下诊断程序义未绑定；不能用跑步代替。|
|I008|Run! / Run|verb 奔跑；跑；跑步|None|reasonable-candidates|孤立命令保留候选合理；参考的奔跑/逃跑并非所有可能用法，不据此强定。|
|I009|By the end of the workshop, Tomas had learned how to repair a bicycle brake. / learned|verb 习得|True|insufficient-evidence|had learned how 表习得技能，现有习得可接受。|
|I010|We learned from the morning bulletin that the bridge had reopened. / learned|verb 习得|False|insufficient-evidence|从公告得知消息，首组习得技能过宽；from 插入结构未覆盖。|
|I011|For the recital, Asha learnt all twelve lines by heart. / learnt|verb 学；学习；学会；背出；记住；记忆|True|insufficient-evidence|by heart 与原始 commit to memory 对应，中文中记住等义保留。|
|I012|The learned historian answered questions about three ancient writing systems. / learned|adj 博学的；有学问的；知识渊博的；饱学的|True|insufficient-evidence|learned 修饰 historian，博学形容词符合来源。|
|I013|Children learn from failed attempts when adults let them try again. / learn|verb 习得|True|insufficient-evidence|从失败尝试习得经验，习得为相容的宽泛核心义，不意味着唯一确认。|
|I014|What she learned was... / learned|verb 习得|None|reasonable-candidates|残句没有补语内容，保留候选；不把默认习得评为确定正确。|
|I015|Please record this voice message on the tablet so that our absent teammate can hear it. / record|verb 记录|True|insufficient-evidence|在平板记录声音，与 register electronically 直接相符。|
|I016|At noon, record the freezer temperature in the paper log beside the door. / record|noun 最高纪录|False|insufficient-evidence|写入纸质日志是动词，默认最高纪录为名词。|
|I017|A scratch on the old jazz record made the needle jump. / record|noun 最高纪录|False|insufficient-evidence|唱片不是体育最高纪录；候选存在但首义错误。|
|I018|Her leap of seven metres set a national record. / record|noun 最高纪录|True|insufficient-evidence|全国跳跃纪录符合 best performance 来源。|
|I019|The court confirmed that the applicant had no criminal record. / record|noun 最高纪录|False|insufficient-evidence|criminal record 是犯罪记录，非最高成绩。|
|I020|Record... / Record|noun 最高纪录|None|reasonable-candidates|孤立 record 可为名词或命令，保留候选。|
|I021|Use the wooden spoon to stir the soup gently. / Use|verb 用, 使用, 应用|True|insufficient-evidence|工具的使用动词与来源 To employ 相符。|
|I022|What practical use does this extra socket have? / use|verb 用, 使用, 应用|False|insufficient-evidence|practical use 是功能名词，默认使用动词不符。|
|I023|The use of pesticides is forbidden inside the greenhouse. / use|noun 作用；功能；机能|False|insufficient-evidence|use of pesticides 为使用行为，不等于 what something is used for 的功能。|
|I024|My aunt used to cycle to the observatory before the new bus route opened. / used|adj 使用的；应用的|False|insufficient-evidence|used to 为过去习惯，不能用应用的形容词覆盖。|
|I025|She refused to be used as unpaid labour by the promoter. / used|adj 使用的；应用的|False|insufficient-evidence|被当作无偿劳力为剥削用法，应用的形容词未表达此义。|
|I026|I did not use the spanner beside thc red toolbox. / use|verb 用, 使用, 应用|True|insufficient-evidence|did not use 工具仍是使用；否定作用于谓词，不要求把词义改为不用。|
|I027|The toddler held a warm cup with both hands. / held|verb 使保持某状态；保持；维持|False|insufficient-evidence|双手拿杯需要抓持义；保持状态不能准确代替。|
|I028|Hold still. / Hold|verb 使保持某状态；保持；维持|True|insufficient-evidence|Hold still 要求保持状态，当前义相符。|
|I029|The lecture hall holds two hundred people without using the balcony. / holds|verb 使保持某状态；保持；维持|False|insufficient-evidence|hall holds 容纳人数，非保持状态。|
|I030|Do not hold your breath while lifting the box. / hold|verb 使保持某状态；保持；维持|False|insufficient-evidence|hold breath 是屏息，不是泛指保持某状态。|
|I031|Could you hold two front-row seats for the family arriving on Friday? / hold|verb 使保持某状态；保持；维持|False|insufficient-evidence|hold seats 是预留，不是保持状态。|
|I032|Hold... / Hold|verb 使保持某状态；保持；维持|None|reasonable-candidates|缺失补语，动词/货舱名词未能排除；保留候选。|
|I033|A volunteer will lead the visitors through the dim archive to the reading room. / lead|verb 带领；引导；引路|True|insufficient-evidence|带参观者经过档案室与 take somebody somewhere 相符，但系统未确认语义。|
|I034|The laboratory found traces of lead in the old ceramic glaze. / lead|noun 领先|False|insufficient-evidence|陶釉中的金属铅被竞技领先遮盖。|
|I035|During the merger, Reva led the committee that negotiated with both suppliers. / led|noun 发光二极管|False|insufficient-evidence|led 委员会为带领过去式，默认LED名词错误。|
|I036|A faded delivery receipt gave the detective a new lead. / lead|noun 领先|False|insufficient-evidence|侦探线索不是竞技领先。|
|I037|With one lap remaining, the cyclist had a lead of eight seconds. / lead|noun 领先|True|insufficient-evidence|eight seconds 为比赛领先，与现有来源相符。|
|I038|Lead... / Lead|noun 领先|None|reasonable-candidates|孤立 lead 缺少词性与读音依据，保留多个合法候选。|
|I039|The bank rejected the loan because the business had no repayment plan. / bank|noun 岸；河边|False|insufficient-evidence|拒绝贷款的银行不是河岸。|
|I040|Otters rested on the muddy bank above the stream. / bank|noun 岸；河边|True|insufficient-evidence|溪边泥岸与 sloping land 来源相符。|
|I041|We bank the weekend takings every Monday morning. / bank|verb 倾斜飞行；带坡度转弯|False|insufficient-evidence|bank takings 为存入银行，不是飞机倾斜。|
|I042|You can bank on Mira to bring the spare key; she has never forgotten it. / bank|verb 倾斜飞行；带坡度转弯|False|insufficient-evidence|bank on 为依赖，不是倾斜飞行；短语未绑定。|
|I043|The aircraft banks sharply to the left as it approaches the runway. / banks|noun 岸；河边|False|insufficient-evidence|aircraft banks 为动词倾斜，默认河岸名词不符。|
|I044|Bank. / Bank|noun 岸；河边|None|reasonable-candidates|孤立 Bank 可指多种词性和义项，保留候选。|
|I045|Inside the parcel was a present for the retiring nurse. / present|noun 当今；现在；目前|False|insufficient-evidence|包裹中的礼物不是现在。|
|I046|Every juror must be present when the verdict is read aloud. / present|noun 当今；现在；目前|False|insufficient-evidence|陪审员到场是形容词，默认时间名词不符。|
|I047|At present, the north entrance is closed for repairs. / present|noun 当今；现在；目前|True|insufficient-evidence|at present 与当前时间相符。|
|I048|Applicants must present an original passport at the registration desk. / present|verb 展出；展示；展览；演示；示范|False|insufficient-evidence|提交护照不等于向观众演示；中文展示表面相近不能充当独立语义证据。|
|I049|After the audience has examined the sealed samples and the lights have been lowered, the chemist will present the new fluorescence technique using a live demonstration rather than slides. / present|verb 展出；展示；展览；演示；示范|True|insufficient-evidence|向观众演示技术，与 give an exhibition 来源相符。|
|I050|The present... / present|noun 当今；现在；目前|None|reasonable-candidates|残句可能为礼物、现在或形容词开头，保留候选。|
|I051|A cold wind rattled the loose shutters throughout the night. / wind|noun 气流；风|True|insufficient-evidence|摇动百叶窗的风与气流名词相符。|
|I052|Remember to wind the kitchen timer before you start kneading. / wind|verb 卷绕；弯曲；盘绕|False|insufficient-evidence|给定时器上发条不是 extend in curves and turns 的弯曲。|
|I053|The mountain road winds between the terraced fields and the quarry. / winds|noun 气流；风|False|insufficient-evidence|道路蜿蜒应为动词，首组气流名词不符。|
|I054|Wind the loose cable around the empty reel, keeping each loop flat. / Wind|noun 气流；风|False|insufficient-evidence|绕线缆是动词，首组风名词不符。|
|I055|Grandfather wound the pocket watch, then placed it beside the lamp. / wound|noun 伤口；伤害；损伤；损害|False|insufficient-evidence|wound 手表为 wind 过去式，首组伤口名词不符。|
|I056|Wind it. / Wind|noun 气流；风|False|reasonable-candidates|句法确定为动词但细义不清；保留候选合理，风名词首义仍错误。|
|I057|Tomorrow, Jo will read the hand-written invitation to her grandmother. / read|verb 看；读；阅读|True|insufficient-evidence|将来朗读邀请函与阅读义相符；读音另核对。|
|I058|Yesterday, I read the inscription beneath the bronze statue. / read|verb 看；读；阅读|True|insufficient-evidence|过去读铭文与阅读义相符；不能因此声称PCM经过人耳确认。|
|I059|Mina has read every page of the field manual twice. / read|verb 看；读；阅读|True|insufficient-evidence|完成态读手册与阅读义相符。|
|I060|I read beside the aquarium. / read|verb 看；读；阅读|True|insufficient-evidence|阅读义可相容，时态和读音仍歧义；不把读音不确定算作语义确定。|
|I061|The spare batteries are in the lower cabinet. / in|prep （表示位置）在…里面、在、于、在…部位上|True|insufficient-evidence|柜内位置的介词释义可相容。|
|I062|The courier walked to the loading bay with two empty crates. / to|prep 给|False|insufficient-evidence|walked to 目的地不是间接宾语给。|
|I063|She checked the pressure gauge while the other engineer sealed the valve. / She|pron 她。|True|insufficient-evidence|she 主语代词为她，已修复义保持。|
|I064|Leave the blue folder with him until the audit ends. / him|pron 他（he 的宾格）|True|insufficient-evidence|with him 为宾格代词，原始来源与显示一致。|
|I065|The overnight train stopped briefly at the border station. / train|verb 培养；培训；训练|False|insufficient-evidence|过夜火车名词被培训动词遮盖。|
|I066|We train new volunteers to use the rescue radio before their first shift. / train|verb 培养；培训；训练|True|insufficient-evidence|培训志愿者与现有动词来源相符。|
|I067|Thc train arrives at platform six in five minutes. / train|verb 培养；培训；训练|False|insufficient-evidence|OCR噪声中的火车名词仍被培训动词遮盖。|
|I068|Train... / Train|verb 培养；培训；训练|None|reasonable-candidates|孤立 Train 的火车/培训歧义保留。|
|I069|After months of practice, I can identify each bird by its call. / can|verb 能够|True|insufficient-evidence|练习后辨鸟的能力与能够相符。|
|I070|The written rules say visitors can enter the garden after sunrise. / can|noun 听头；罐头；马口铁器|False|insufficient-evidence|书面规则允许进入是情态动词，首组金属罐名词不符。|
|I071|An empty can of tomato soup rolled beneath the bench. / can|noun 听头；罐头；马口铁器|None|insufficient-evidence|原始英文确为金属容器，但听头/马口铁器的中文自然度待审，不以英文身份正确认定中文完全正确。|
|I072|Can... / Can|noun 听头；罐头；马口铁器|None|reasonable-candidates|残缺 Can 保留容器与情态候选；其中英文资料无中文时单独记录缺口。|
|I073|These seedlings need clean water even when the room is cool. / need|verb 必要；要；要求；需；需求；需要|True|insufficient-evidence|植物需水与需要核心义相容。|
|I074|You need not unlock the rear gate; the delivery has been cancelled. / need|verb 必要；要；要求；需；需求；需要|None|unverifiable|参考将 need not 的否定义映射到单词 need，原始 modal 定义为 have to；评价单位有争议，不能更改gold或按缺少不字判错。|
|I075|There is an urgent need for blankets at the temporary shelter. / need|verb 必要；要；要求；需；需求；需要|False|insufficient-evidence|urgent need 为需求名词，首组需要动词不符。|
|I076|Need... / Need|verb 必要；要；要求；需；需求；需要|None|reasonable-candidates|残缺 Need 缺词性及补语，保留候选。|

I074 保留参考答案不变，原始modal定义与句子否定的评价范围需要复核；没有将其算成通过。I071 英文金属容器身份成立，不能据此认证中文自然度。I060仅读音歧义，阅读义首义可相容，但系统未确认语义。

全部音标与来源事实见 frozen-results.json.gz；本表不进行人耳认证。
