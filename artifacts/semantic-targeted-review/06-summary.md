# 语义质量定向复核

基线5341e5e8cf47bce1655586b2fdf3501cfefd23f6，ui-hints-wip；起始仅用户已有未跟踪artifacts。仅输出本目录六文件。完整审计及最终四文件只读保护，未重新扫描词库、18万句、导出12GB或新增版本。

## 120条分类

A27：相对明确冻结POS存在结构错配，实际来源有正确POS候选；不是独立语言专家认证。B0、C0：没有确认新的词形或英文中文绑定错误。D84：参考候选身份可定位、当前首义不符旧参考，作为DEVELOPER_PROVISIONAL登记，不等于84条新确认错译。E7：can/I070、driven/N036、give up/N066、led/I035、mean/V346-011、record/I016、Wind/I054的当前中文可能合适，需分开核对词面可用与严格来源细义；只提出复核建议，历史标签不翻转。F0，G1为Wind it.语境歧义，H1证据不足。总计120，逐行保留原句、原始行号、原首义、参考和建议。sourceIdentity是实际原始身份JSON的SHA256，可回查03-senses.jsonl；displayConceptId单独保存，不假冒上游senseId；sourceReferences保留真实URL/记录ID/synset/原始定义和许可。

## 真实修复

旧审计gold.expected实际为应用输出快照。新增normalizeAuditReference明确applicationSnapshot、semanticReference和legacyVerdict，并标记applicationSnapshotIsGold=false。新导出用旧快照核对是否能复用历史审核，不把它当正确目标；旧审核和最终四文件不重写。

句法已支持裸祈使句，但Please前置造成宾语命令未进入动词候选路径。只复用既有BASE/词形/POS及宾语规则处理单个Please，不按词头强制POS、不增细义确认。原引用反例Please wind the clock: the opening words of the play.在首次619对照中出现词性变化；先增加红测试，再只对新分支收紧冒号/分号/换行边界。反例恢复原行为；未继续扩规则。

旧失败2条POS改善：address从计算机地址转为动词写地址；寄至，原英文put an address on (an envelope)支持包裹语境，计开发源证据下1条首义改善。book从书籍转为动词登记、预订、控告，但混杂控告且首项缺英文定义，细义仍待核，不计完整语义成功。其余118条不改产品（包含7疑似误报），不以猜测补细义。May/may/current/since/patient/firm/lighter/port/round等没有新增可靠边界，保持候选；bank/plant/spring/volume等不增加相邻关键词细义猜测。

## 前后质量

历史120失败和279参考原标签不变，7个建议不计产品提升。同279例开发源证据观察：159合适/120不适合→160合适/118不适合/1待核；此为局部复核，没有新独立真人集，不宣称泛化或专家认证。

619既有/边界语境仅address和book三个句子首项按预期变化（含新增book正例）；raw/details/原始来源/未决关系/IPA/手写信息相同。另seal首项本已合适，只增加POS证据状态；4条状态变化均为候选，不是细义成功。279例candidate144→147、insufficientEvidence134→131、confirmed仍1；不能将所有candidate当作语言审核正确。未新增confirmed，既有confirmed及读音证据保留。无上下文和名词/引用/歧义反例不误用新分支。未修改正式词典、IPA、TTS、OCR、PiP、主题、用户数据或存储。

## 真实验证

初始定向3失败/6通过→9通过；引用反例1失败/9通过→10通过。最终全量1387/1387、150文件，主TS和speech TS、正式构建、差异检查通过。既有大chunk和jsdom scrollTo提示仍保留，不假称无警告。未删除或降低旧断言。

独立临时Chrome仅本项目回环地址：修改前后address/book四次阅读点词、迷你→完整卡、Escape和五档320/390/768/1100/1440宽度无溢出通过，pageerror/外部请求0。未重复200%/PiP/收藏持久化浏览器流程、OCR图片、44PCM或无关性能基准，未改对应模块，不能冒称此次已浏览器复测。专用服务按命令/cwd/端口归属已关闭。

六份文件说明：01为程序证据分类与开发暂定复核；02为参考修订建议，自动翻标签0；03区别2条POS恢复与1条明确首义改善；04保留118条未修；05含实际619前后/浏览器/测试记录。本次不扩展同POS细义规则，不用弃答制造分数。最终提交SHA见本报告最近git log和最终回复。
