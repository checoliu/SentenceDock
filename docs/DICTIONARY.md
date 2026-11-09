# V0.1.1 词典资源核实与实现

## 选择依据（2026-10-23）

已通过 GitHub 官方连接读取 ECDICT 的 LICENSE、README、最新提交，以及 Wiktextract README 和最新提交元数据；同时核对中文 Wiktionary 版权声明与 Kaikki 原始下载说明。

| 候选                                                                         | 许可证及维护证据                                                                                                                       | 决定                                                             |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)                  | 仓库 LICENSE 为 MIT；最新提交 bc015ed2e24a7abef49fc6dbbb7fe32c1dadaf8b，2025-03-28。README 描述多来源汇编及历史抓取。                  | 本次不打包该数据，避免把仓库许可当作每项历史内容来源的独立核验。 |
| [tatuylonen/wiktextract](https://github.com/tatuylonen/wiktextract) / Kaikki | 软件 MIT，最新提交 f9fe161b9dd1e898352c51bef7295e774bba2ef1，2026-10-23。数据与软件分别授权，Wiktionary 文本可按 CC BY-SA 4.0 再分发。 | 选中文 Wiktionary 原始数据；不复制抽取器实现。                   |
| CC-CEDICT                                                                    | 汉英方向，与所需英文原词、英语音标及屈折形式不匹配。                                                                                   | 不用于本次词典。                                                 |

原始数据：[Kaikki zhwiktionary rawdata](https://kaikki.org/zhwiktionary/rawdata.html)，转储 2026-10-01，抽取 2026-10-20。直接使用原始 gzip，不使用带其他来源合并的后处理字典。数据授权：[中文 Wiktionary 版权](https://zh.wiktionary.org/wiki/Wiktionary:版权信息)。分发时选择 CC BY-SA 4.0，不使用 GPL/AGPL 程序实现。完整署名、协议全文、哈希和加工声明随 public/dictionary/NOTICE.md、CC-BY-SA-4.0.txt、manifest.json 提供。

## 数据处理与真实限制

只提取英语词头、中文义项、音标、词性、词形关系；去掉其他语言、媒体链接、引用例句及不含中文的抽取异常。基础词条的旧式标题、列表与纯字面释义在抽取包中存在遗漏，使用维基词典官方 API 的固定公开词条补充；补充快照及逐词条 revid 在 scripts/wiktionary-supplement.json，处理脚本亦已提交。字面释义保持来源原样，不修编或生成译义。

数据存在简繁混合、旧格式、词性或当前形态音标缺失；这些情况明确显示缺失，不承诺完整覆盖，也不把原形的音标标成当前形态音标。来源本身可能有缺漏，候选义项应由用户核对。词库是产品数据，不是演示数据。

## 词形与语境

- 反向词形索引和 form_of 链优先；常见不规则变化和缩写展开为自写英语语法规则。只有实际收录的目标可返回释义。独立词头不会任意追溯成方言拼写。
- 常见复数、过去式、现在分词、带点缩写、撇号缩约均可作为完整词元点击。不同原词仍使用 V0.1 ID，不因还原合并用户卡片。
- 不使用未核实的后缀删改推断；news 等不屈折词阻止错误回溯。同形多义保留；如 saw 可能是名词原词，也可能来自 see。she’s 展示 she is / she has，不能确定时不选定某一种展开。
- 金融、河流地理、计算机领域采用有限词语线索排序：至少两个不同线索词命中时，将匹配现有中文释义的义项靠前，标明语境参考。不删其他释义，不声称推断了具体含义。
- 缩写展示展开词头的字典义；没有短语义项时不组合生成中文翻译。

## 手动与原句保护

自动结果是可编辑建议；一旦用户输入，当前查询不得覆盖。旧卡片一律按手动优先处理，包括用户刻意保留的空值。新查询使用当前点击原句，异步晚响应在卡片卸载后丢弃。相同词的收藏原句与当前点击句分开显示，默认保留收藏原句，显式勾选或点击当前义项后才采用新来源。

数据库仍为 schema 1，store 不变，JSON version 1 不变；只增加可选 meaningOrigin 和 dictionarySource 字段。旧记录不重写、不清空；导入导出保留可选来源信息和全部原有学习字段。

## 离线、发音与隐私

运行时只读取同源 /dictionary/ 静态 JSON，内存缓存索引；请求只含分片名，不含查询词、原句、Cookie 或用户笔记，无外部查词服务。互联网断开但本机服务器运行时仍可查词；此版本没有 Service Worker，不承诺关闭本机服务器后仍能加载网页或尚未加载的分片。

发音只在点击按钮后调用 SpeechSynthesis，过滤 localService=true 且语言为英语的声音。无本地声音、API 不支持或播放失败时显示提示，不自动改用远程声音；切换卡片取消旧发音。只传所选单词给本机语音，不传整句。依据 [SpeechSynthesisVoice.localService](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) 区分远程与本地，voiceschanged 支持异步安装的声音。

界面展示本地来源说明；如果用户主动访问说明中的外部来源链接，需要联网，应用不会自动打开。

## 审查回归

独立只读审查复现 news/new、bored/bor、ties/ty、hated/hat 的错误还原，以及收起再展开导致未保存草稿丢失。新增 5 项回归先观察失败，再移除后缀猜测并保持编辑器挂载。原有交互测试等待真实文档事务结束后再点击启用的收藏按钮，保留全部保存/搜索/复习/删除断言。

## V0.2 复核

词库及补充快照未修改。署名、原始SHA-256、来源和修订号保持原样；新增OCR软件/英文识别模型的独立许可见 CAPTURE.md 和 public/ocr/NOTICE.md。词典数据许可不扩展为整个项目的代码许可证；本阶段未改全项目代码许可。

## 完整词卡扩展核实（2026-10-24）

通过 GitHub 官方连接逐一读取候选 README/许可证、EWN 最新提交；数据许可与抽取软件许可分别核对。固定证据与完整归属在 [扩展 NOTICE](../public/word-details/NOTICE.md)、[manifest](../public/word-details/manifest.json)。应用代码许可证未改变，原 public/dictionary 数据与数据库均未修改。

| 资源 | 数据来源、实际许可及义务 | 集成决定 |
| --- | --- | --- |
| Wiktionary / Kaikki | Simple Wiktionary 原始抽取（2026-10-02 转储 / 10-21 抽取），文本 CC BY-SA 4.0；beautiful / understood 的 English Wiktionary 逐词 IPA 快照亦同许可。保留贡献者署名、逐词入口、许可和变更说明；派生数据须同许可。可离线、商业使用。Kaikki/Wiktextract MIT 只涉及程序。 | 新增英文释义、例句、词形与带显式地域的 IPA；旧中文词库保留。无可靠中文翻译不补写。 |
| [globalwordnet/english-wordnet](https://github.com/globalwordnet/english-wordnet) | 2025 core，原 XML 固定哈希；仓库核验 HEAD 45fdb60396dc804526b85f21a23c59983c2c396a。EWN CC BY 4.0，继承 Princeton WordNet 归属与免责。可离线、商业使用，无 GPL 要求；保留两套原文许可。 | 英文义项、按 sense ID 的同义/反义/派生关系及句型；不使用 Plus/namenet。 |
| [open-dict-data/ipa-dict](https://github.com/open-dict-data/ipa-dict) | README blob 1410e97ecfcd7109d5da21bc9a3a8da6db83a36d 明示默认 MIT 不替代第三方许可；UK 来自 leoboiko/ipacards（GPL-3.0），US 来自 cmudict-ipa / syllabify，仍需追溯原始 CMUDict。 | 整体跳过，不以仓库 MIT 覆盖 UK GPL 或 US 原数据义务。 |
| [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT) | LICENSE MIT，本次读取的 README 描述多来源收录和历史资料；顶层 MIT 不证明每项第三方正文、音标和例句授权。 | 跳过，不导入任何内容。旧阶段选择不变。 |

新增数据有 157,222 个规范化词头，196,787 条来源/词性记录，gzip 总计约 14 MiB，按首字母懒加载；原压缩转储不入 Git。全部分片 SHA-256、源 URL/日期、补充快照哈希在 manifest；许可证原文随包提供。数据组合派生文件按 CC BY-SA 4.0，EWN 原内容仍保留原 CC BY 4.0/Princeton 条款。重新生成使用标准库：

```sh
python3 scripts/build_word_details.py /path/to/simple-raw.jsonl.gz /path/to/english-wordnet-2025.xml.gz
python3 -m unittest discover -s scripts -p 'test_*.py'
```

音标匹配 exact clicked spelling + POS + 上游明确 US/UK/RP 等地域标签；不凭拼写、音频文件名或 TTS 声线猜测。未注明地域的原中文词库音标可折叠查看，缺失对应 IPA 明示「暂无音标」。例如 record 的名词、动词音标分行，understood 不拿 understand 的音标冒充。

中文义项按来源词性/及物性分组；英文义项保持独立来源，不把两份词典义项硬配对。原句完全匹配词典例句才标为证据，已收录 that 句型只显示候选，不据频率确定语义。无可靠数据时隐藏例句/词组/派生等部分；未引入生成翻译、易混词或虚构用法。词典词组仅为已存在的多词词条索引，不宣称常用频次。

词卡的美/英音分别调用用户保存的 Kokoro US/GB 声线，语速共用现有偏好；内存音频缓存按原文本、声线、语速区分（32 条 / 20 MiB / 5 分钟）。不会为同形异音词伪造词性发音控制：显示多读法并提示合成语音未按词性校准，可朗读原句核对。完整句子朗读保留。语音现状与离线边界见 [SPEECH.md](SPEECH.md)，此前仅 SpeechSynthesis 的说明为历史版本。

浏览器运行只请求同源静态分片（gzip 由 Chrome DecompressionStream 解码）；无外网也能查询，需本机服务器仍运行，不新增 Service Worker。外部商业词典只作为显式查询链接，不读取正文/音频。词卡详情不写回词库或用户记录；手动释义和既有收藏/原句/复习状态的优先规则不变。

## V0.2.3：IPA 管线与简体视图（2026-10-24）

本轮从原始 gzip/LMF 字段逐层核对至真实 Chrome。love 在 Simple Wiktionary 中仅有未标地区的 `/lʌv/`，相邻的 US/UK 音频标签不能用于推断该 IPA 的地区。旧转换脚本只从 tags 取地区、将同时带 US/GB 的音标丢到 unknown，EWN 又只导出带 US/GB variety 的 IPA，造成有效通用音标丢失。现保留 tags + raw_tags，明确共享地区发音输出两条地区记录；未知地区仍不猜测。补充 love 的 English Wiktionary 音标同时明确 General-American / Received-Pronunciation，合法标成两栏相同 `/lʌv/`。

其他八个重点词原分片已经有地区 IPA。前端另有可复现的兼容缺陷：HTTP 透明解压后仍盲目执行 gzip 解压，会失败；现按实际 gzip 头解析，加载中/失败/真实缺失分别显示。没有用户旧请求日志，不能据此断言当时所有缺失都由该兼容缺陷造成。当前默认 Vite 与 Chrome 的已知词查询实际验收会单独记录。

可重复检查：`python3 scripts/check_ipa_coverage.py`。固定基线 99e3124 与当前分片的逐词、逐词性、地区、来源/标签比较见 [ipa-coverage-v023.json](ipa-coverage-v023.json)。九个指定词现在 9/9 均有可靠美音和英音 IPA；全库 157,222 个词头中 11,661 个有双地区 IPA、14,038 个有美音、14,975 个有英音、17,275 个只有未标地区 IPA、122,595 个无 IPA。覆盖数字不把原形的音标算作屈折词形，也不使用词形拼写或 TTS 猜测。

OpenCC 授权：通过 GitHub 核实 nk2028/opencc-js 的 v1.4.2 软件 MIT、THIRD_PARTY_LICENSES.md 明确 bundled opencc-data 是 Apache-2.0；npm 固定稳定 1.4.2（没有升级其他依赖）。完整双许可证、第三方归属和使用说明在 public/licenses/opencc-js。选用词组级 `twp → cn`（大陆用词），统一转换词典副本中的 gloss / translation；英文定义、词头、IPA、标签、词源名称、授权信息、内联代码及用户已有/手动笔记不改写。头髮/發展、乾隆/著作、滑鼠/軟體等混合词组有回归；转换不是翻译，也不凭此改写含义。新收藏可采纳简体自动建议；旧记录不迁移、不批量转换。

## V0.3 中文优先分层查询

原中文抽取漏掉旧式 vt/vi 词性模板和部分字面定义，且只有模板占位的词形无法提供有效义项；原形缺失使查词链中断。EWN 保持英文资料来源，从不当作中文释义。现在统一过滤模板和纯英文伪中文义项，在已有中文词典之后合并小型 v03 分片，利用现有真实词形索引连接原形中文；用户已保存/手改的释义仍优先且不迁移。

补充来源：中文 Wiktionary 官方批量 revisions API 的字面中文定义，beautiful 的官方已展开 parse 响应；另一层是 English Wiktionary 经 Kaikki 单词 JSONL 提供的明确 Mandarin/Chinese 翻译。只取词头、词性、中文翻译及上游英文义项关联，不导入引用、商业例句、音频或其它语言译文；不把英文义项机器翻译成中文。均为 Wiktionary 贡献者 CC BY-SA 4.0，保持独立数据许可，不改变应用代码许可。每页修订号/URL/内容哈希、English JSONL URL/哈希及分片哈希见 public/dictionary/v03-manifest.json。原始 Chinese shards 和 EWN 分片不变。

维护命令 scripts/fetch_chinese_v03.py 只针对缺失词与有限审计样本；Wikimedia 限流时尊重 Retry-After，批量减少请求，Kaikki 使用单词级资源并限制单份6MiB。未下载庞大全语言转储。应用运行时只查询同源静态分片，不联网查词。

质量检查：node scripts/check_dictionary_quality.mjs；报告 docs/dictionary-quality-v03.json 同时列出基线与新中文覆盖、英文覆盖、模板缺陷、未知词性及固定 seed303 全库随机抽样。scripts/quality-wordlists.json 的重点26词来自本任务；常用/四六级学习对照词由应用自行编选，仅为样本而非官方考试全量词表。未能逐项确认完整官方词表再分发许可，因此没有将商业/授权不明的四、六级词典打包，也不宣称官方 CET-4/CET-6 全量覆盖率。自动结构检查不能证明释义的语义正确率。

本次检查的 mahavivo/english-wordlists 无可见 LICENSE，且 README 有金山/COCA/商业词典来源；KyleBing/english-vocabulary 顶层 BSD 不足以确认第三方释义授权。均未导入其词表、释义或例句。

P0 实际结果：重点词15→26/26，常用106→139/140，CET-4学习样本55→112/113，CET-6学习样本45→114/116；中英文212,029词头并集固定随机抽样中文42/100、英文73/100。有效义项模板缺陷0；随机样本16/100至少含一条未知词性（不等同16%语义错误）。人工核对26个重点词首屏义项时发现 would 同音元信息误入定义及 went/going 混入 go 名词义，已排除并加回归；原词库 go 的“围旗”等历史文字错误仍保留源样，不能声称全库语义错误率为0。完整语义错误率未由自动化测出。

### V0.3.1 展示规范化

无新增词库或授权来源。保留全部原始分片；仅对同词性、标点空格等价中文去重，或在明确同sourceSense及相同限定标签/领域时合并中文别名。不同核心义项保留，未知词性明确显示，不凭EWN英文生成中文。advance的预先/提前别名合并；不足的常用义项仍须以后核实数据，不冒充已完整。缺词本地记录上限100词，不存原句或外发。

## V0.3.3 当前词形修复

interesting的当前英文形容词和IPA已存在，但中文缺失，原先补入interest动词义，造成词性误导。新增4个当前词形的字面中文补充，不改原始a–z词库：interesting“有趣的；有意思”、interested“感兴趣的；有兴趣的”、learned形容词“博学的；有学问的”及动词“学习”、learning名词“学习”。不编造“引人入胜的”等未收录译义。

三个旧式中文页面没有词性标题且分类标签不可靠；仅选择与本地Simple Wiktionary明确形容词词条相符的字面义项，不机械套用分类。learning来自English Wiktionary明确noun/Mandarin翻译字段。固定修订号、原文SHA-256、字面选择与POS核对说明见scripts/lexical-v033-supplement.json及public/dictionary/v03-manifest.json。维护脚本apply_lexical_v033.py可幂等重放，原始文本保持原样，展示层统一简体。

2026-10-25重新核对[Wiktionary版权声明](https://en.wiktionary.org/wiki/Wiktionary:Copyrights)：选用CC BY-SA 4.0，保留Wiktionary contributors及逐词条修订/历史链接；复用已有协议全文，不抓取商业词典、引文或音频，不更改应用代码许可证。原形释义保留在“原形与词义参考”，不作为已有当前词形中文义的替代；手动释义仍优先且不重写旧记录。

## V0.3.4 统一词义整理（没有新增数据源）

word-presentation.ts消费原始词典副本与词形表，标准化POS、按来源确认根词映射、合并精确重复与同一sourceSense别名；不同POS与核心义项保留。不以模型翻译或WordNet英文填中文。展示和收藏共用details与句子证据，手动释义不改写。排序依据明确义项与标签，不伪称频率/唯一语境。源ID与可靠性留在模型，原始数据/NOTICE/许可证不变，英文和地区IPA独立。七个真实词及空内容回归见V034-VALIDATION.md。

## V0.3.5.2 独立语境候选数据

新增 `public/context-lexicon/v0352.json`，96条记录，仅补 minute、lead、advance 的真实来源义项，不改原有89份词库/音标工件。minute的中文形容词义在旧抽取中缺失；lead生活方式义在既有英文候选中缺失。advance的提前义原来存在，旧模型选错并非缺词头。

数据来自中文/英文Wiktionary固定revision及Kaikki单词级快照，选择CC BY-SA 4.0；完整版本、来源SHA、逐项归属、历史链接、变换及排除范围见 [来源记录](context-v0352-sources.json) 和数据内sources。保留英文义项原文与有贡献者授权的41条用法例句，排除引用/引文、媒体、商业词典及无明确翻译对应的拼接。英文词典中文翻译区只提取明确标注的Mandarin文字，不用模型补成词典义项。运行时仅规范化来源中文；不改用户笔记。

CC BY-SA义务适用于这份数据及其修改：再分发须保留署名、许可链接、修改说明及相同许可；既有数据许可独立保留，项目程序代码许可证不因此改变。English-only义项的上下文中文由Qwen译出时明确标“AI译文”，不写回词典或冒充原来源中文。

语境层使用所有已加载候选，并按词性与上下文将有界子集送给模型。当前上限256个来源候选/32个模型提示候选；超限不作确定判断、说明未穷尽。真实来源ID包含来源、词头、词性、局部ID及原定义，防止Simple Wiktionary同形分节复用局部序号而串义。通用语法线索只辅助提示，不删除竞争词性；短语取自真实词条及其形态/词界匹配，保留字面候选，不把短字符串匹配当成语义证明。

## V0.3.5.3 正式词卡可靠来源

正式离线查词按需合并 `reliable-zh-v0353.json`：只复制上一版已核验快照中14条贡献者原文中文，保留父文件SHA、原文、固定版本/来源、署名与CC BY-SA 4.0义务。未复制82条English-only定义为中文，未导入Qwen译文或质量测试答案；来源、许可、原始哈希等字段不足时安全跳过，补充文件不可用仍保留旧词库。原有89份词库/音标工件不改。

查词结果按词性列候选，不自动认定语境。选用后将词性、原文中文、对应来源和当前原句存到既有WordCard字段；不反写源数据、不迁移数据库。相同中文可去重，但不再把另一来源的英文定义嫁接到保留的出处；展示排序别名标记不是义项确认。所有剩余义项可展开选用，手动笔记仍优先。异读只展示真实词典记录及原标签，未标地区不冒称英/美，不让单词TTS判定当前读音。

旧9条missingSource并非9条非法来源：7条未找到完整当前义，2条已有合法表达核心但关联缺失；逐项追溯、隔离策略及旧报告勘误见[V0353-SOURCES.md](V0353-SOURCES.md)。旧76/120参考、gold和分数未改；正式流程不读取研究预测或AI语境结果。新增数据不改变程序代码许可证。

## V0.3.11 释义质量修复

- 新增 `public/dictionary/v0311-*.json`：沿用本项目已使用的 English Wiktionary/Kaikki 来源，按选定词头提取明确的中文译词，不下载全量数据。数据 CC BY-SA 4.0、原作者 Wiktionary contributors、原始逐词 URL/哈希、派生分片哈希、排除记录见 `v0311-manifest.json` 和 `NOTICE.md`。只选译词字段，不使用引用例句、商业词典正文、音频或词源；项目代码许可证不变。
- 原始主分片、v03 分片、IPA/英文词典资源不覆盖；所有转换在新的派生分片与查询展示层进行。首次使用按首字母加载，小文件有 Promise 缓存；没有远程运行时查询。
- `meaning-ranking.ts` 删除“只要有 sourceSense 就靠前”及固定名词优先规则。明确句法线索只提升候选词性；Simple 学习词典的基本解释和词性顺序用于展示参考，限定领域/古旧/方言标签保留。没有语料词频数据，未生成任何词频分数，也不声称唯一语境义项。
- 名称条目只有在英文明确记录 language 义项、或中文与该源义项严格相同的情况下，才能以学习用普通名词展示；姓氏和地名不据拼写重分类。动词/名词屈折的 canonical、positive、Singular 标记用于验证原形关联，补充被同词性当前词条挡住的原形义项；保留原词、原始词性和来源。单纯“某词的过去分词”等说明保留，但排在实际中文意义之后。
- 完整卡、简义卡、700ms 预览及新收藏的自动释义复用同一展示模型。原有手动笔记/已存词典释义、来源句子和复习记录不重新写入。排序不构成词义确定结论。词卡可以展开其他词性和义项，不恢复“选用”。
- 对 150 个开发编写的分层样本保存修改前/后 JSON。该样本包括 130 个真实词汇、10 个构造缺失词、10 个手动笔记，不能代称常用词或四六级全量覆盖。质量判断为开发审核，不是独立真人认证，详见 `V0311-VALIDATION.md`。

## V0.3.13 多来源中文补全（2026-10-29）

新增 COW/PWN3 精确概念关联、经许可的英汉数据汇编、固定缺词集合的 English/中文 Wiktionary 源复查。原有词库/音标资源不改写。程序不把英文 EWN 解释算作中文；补充源失败保留其他结果；大小写不再隐藏 English 的语言义；明确来源词形与短语分别组织；完整来源/版本/SHA/许可、拒绝来源与复现说明见 [V0313 SOURCES](v0313/SOURCES.md)。

新资产独立在 `public/dictionary/v0313-*.json.gz`，本机按首字母加载，16 分片 LRU、128 结果 LRU，跨入口共享。精确重复保留全部归属；未知词性保持未知，不推断唯一语境义。手动/旧记录原样保存，历史自动词典摘要作为“已存释义”可查看，不静默改写。数据的相同方式共享义务仅适用于对应衍生数据，不扩展为项目代码许可证。

覆盖率不代表准确率、常见义完整率或独立真人审校。全面实测与剩余缺义在 [V0313 验收](V0313-DICTIONARY-VALIDATION.md)；外网断开但本机服务器运行时无需云端即可查已打包词典，无 Service Worker，不承诺本机服务器关闭后继续载入未缓存文件。

## V0.3.14 义项深度 / IPA（2026-10-29）

复用既有模型，新增来源概念分组、精确英文定义身份关联、源端 qualifier 限制和独立的地区 IPA 分片。完整卡默认六个有证据的不同来源概念；近义表述不计作多个核心语义，其他合法译项仍可展开。手动记录、旧收藏、原始词库、OCR/PiP/TTS 和数据库结构不变。

Wiktionary 的中文与地区音标保持 CC BY-SA 4.0；CMU 原音素仅转换为美式宽式 IPA，保留原许可、重音、源行和转换版本。不使用 GPL 英式 ipa-dict，不猜词形发音。来源、重建、质量分母与限制见 [V0314 来源](v0314/SOURCES.md)、[验收报告](V0314-DICTIONARY-IPA-VALIDATION.md)。

V0.3.14 同时处理中文维基英语子集 `senses.glosses` 与英文维基 `sounds.note` 的显式地区列表；并不从音频名、TTS 或拼写推断地区。已逐条核实的 CC-CEDICT 简体概念译文标为 `sourceChineseVariant=zh-Hans`，避免地区词汇转换将“行程”变成“进程”。完整新增来源、局限、覆盖率及数据体积见 `V0314-DICTIONARY-IPA-VALIDATION.md` 与 `v0314/SOURCES.md`。


## V0.3.19 来源结构与展示分离

未增加或改写原始词库/IPA。派生分类审核把已确认的中文 Wiktionary 分类标题与语法说明从直接译义移入可展开用法区，并保留原限定、源身份和未决关联；不按中文相同合并语义。派生资料保留 CC BY-SA 4.0 归属，详见 [本轮来源说明](v0319/SOURCES.md) 和 [验收及未决项](V0319-DICTIONARY-CATEGORY-QUALITY.md)。机器扫描不等于完整词库语义审校。


## V0.3.20 音标地区证据与中文精度

原始词库、IPA与索引不变。复合中文地区标签按完整显式地区列表读取，不从音素或拼写推测口音；确认词性冲突保留原记录并退出默认音标池，泛地区异读显示实际词性与源定义。4条精确源中文展示具体化，另1条历史范围译文隔离待审，无新造译词。来源、共享义务及实际审核范围见 [V0320来源](v0320/SOURCES.md)、[报告](V0320-IPA-SEMANTIC-QUALITY.md)。


## V0.3.20.2 基础词精确修复

`src/function-word-references.json` 是两条显式标注的宾格派生：沿用既有中文 Wiktionary 修订 him（8446218）、whom（6014418）的原文语法关系，以及已固定 CC-CEDICT / MDBG 版本的“他”“谁”中文原词。不是 AI 翻译，不伪称目标词条原文已有组合中文；源修订、原行、SHA-256、作者归属和派生方法随记录保留。数据及其适应性修改按 CC BY-SA 4.0 保留署名、原许可与适用共享要求，代码许可证不变。

`node scripts/prepare_v0320_2_references.mjs --check` 可用已有源缓存验证重建一致性；原始词库和 IPA 分片未修改。其余修复采用精确来源身份的展示审核，不反写原始义项。详见 `docs/V0320-2-FUNCTION-WORD-QUALITY.md`。


## V0.3.41 有界句法元数据

`src/contextual-lexicon.json` 仅包含现有离线资料的词性与显式屈折词形位标记，不含新译义或音标。由 `python3 scripts/build_contextual_lexicon.py` 从既有 Simple English Wiktionary（CC BY-SA 4.0）及 Open English WordNet（CC BY 4.0，保留 WordNet notice）分片确定性生成。来源文件逐项 SHA、记录数、版本与归属见 `docs/v0341/LEXICON-SOURCES.json`；原始许可文件继续保留，派生词性元数据按 CC BY-SA 4.0 保留署名和适用共享要求，代码许可证不变。

它仅支持保守的词性偏好；词性不是细义或读音证明。字面名词搭配只有已有 PWN 来源 ID、完整英文定义、词性与 EWN 同义表达均一致时，才可优先现有中文义。原始记录、来源身份及未决关联不反写。
