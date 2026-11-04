# SentenceDock V0.3.18 中文词典质量与性能验收

日期：2026-11-04。基线 `1d5044e9860c90834283130a79cd1cddaf714bf4`；分支 `ui-hints-wip`；开始时工作区干净。没有 reset/clean、覆盖用户修改、推送或部署。

本轮交付：对有可复核来源证据的错译建立精确、可撤销修正；完成固定500词的新证据审核记录和全表保留检查；增加有界纯计算缓存。**不是全词库中文已准确、自然或完整的认证，也未完成独立真人语言审校。首义排序的广泛改进没有交付：实验产生 lead 冷门义前置，已撤回。**

本报告归属的最终提交可用 `git log -1 --format=%H -- docs/V0318-DICTIONARY-QUALITY.md` 读取；完整 SHA 在交付消息中提供，不在文件中伪造包含自身的 commit hash。

## 1. 事实来源、审核范围与固定样本

未增加词典、模型或依赖。使用已有 Wiktionary/Kaikki、koreader-dicts、COW/PWN3/OMW、CC-CEDICT 等。原版本、hash、署名与许可见 [本轮来源声明](v0318/SOURCES.md) 和原 manifests/NOTICE；原许可资产未改。CC BY-SA 4.0 派生摘录保留共享要求和适用 WordNet 通知，不改变应用代码及用户笔记的权属。

固定500词沿用 V0317 的冻结集合，便于前后比较；这是新的审核字段/证据输出，不冒充新独立盲测词表。覆盖高频3000/10000、NGSL/NAWL、CET历史样本、多义/多词性、语言/国籍、技术、口语/短语、变形和历史错误。全部实际来源输出位于 [audit-records.jsonl.gz](v0318/audit-records.jsonl.gz)，含 word、lemma、partOfSpeech、senseId、chineseMeaning、englishDefinition、sourceId、usageLabel、semanticGroup、frequencyEvidence、reviewStatus、problemType、proposedFix、verificationEvidence。空证据明确为 null/空集，不补造。

- **500词、11,707条来源记录、9,399个事实概念结构单元**。结构单元可能跨源重复，不是9,399个语言学独立义项。
- 全表固定并集 **10,888个拼写**完成前后原查询/IPA比较。全表和500词结果分别见 [audit-summary.json](v0318/audit-summary.json)、[all-word-results.jsonl.gz](v0318/all-word-results.jsonl.gz)；源反转、来源完整性和标签检查针对500词。
- 1,601个显式身份关联、9,987个 unresolved 保留；关联数与重复来源记录数不是同一分母。unresolved 不等于错误、无授权或缺中文。

| 审核状态（互斥，来源记录为单位） | 数量 | 能证明什么 |
| --- | ---: | --- |
| source-confirmed-correction | 11 | 9条精确元组修正规则已通过开发来源核对 |
| cross-source-agreement | 931 | 同POS/英文定义/中文在另一来源一致；可能共享上游，不证明翻译正确 |
| rule-flagged | 0 | 指定运行时格式规则未命中；不等于没有语义错误 |
| pending-semantic-review | 10,765 | 尚未取得足以逐项确认翻译的证据，保留待核验 |

另有939条记录存在跨源完全一致（与修正状态可重叠），不可与上表直接相加。程序检查、选定记录的开发来源核对、独立真人审校严格分开。本轮独立真人审校0；不报告虚构语言准确率/首义正确率。

## 2. 真正纠正的中文及来源链

[9条修正规则](../src/sense-corrections.json)命中**11条来源记录实例，涉及2个词头**；重复来源实例不计作11个独立词义。逐条身份、原义、改正义、原因与证据见 [correction-ledger.json](v0318/correction-ledger.json)。

| 实际源义 | 原中文 | 修正后的规范化事实 | 核对依据 |
| --- | --- | --- | --- |
| American n. 美国英语方言 | 美国人 | 美国英语；美式英语 | 原英文明确 dialect of English；已有同POS COW/PWN中文对应语言义 |
| English n. 熟练运用英语的能力 | 英语, 英文 | 熟练掌握、使用英语的能力 | 原英文 facility/ability；已有中文 Wiktionary 对应译义 |
| English adj. 与 England 有关 | 英国人的 | 英格兰的 | 原英文 Of or pertaining to England；已有中文同词性资料 |
| English n. people from England（数条固定记录） | 英国人/英国人的/英语等错配 | 英格兰人 | 原英文与合法中文群体义交叉核对；保留群体限定 |
| English adj. Englishman/Englishwoman/the English | 英国人的 | 英格兰人的 | 原英文指人群，不能泛化至全英国 |

完整链条：固定词头与POS → 来源URL/记录ID → 原英文与原中文 → 查询边界 → 规范化派生事实 → 精度分层 → 统一词卡。错误主要在既有来源汇编或早期双语义项配对，不能只因顶层词头相同就把“人”“语言”“语言能力”视为同义。

修正器同时核对词头大小写、POS、来源、记录ID（包括缺失状态）、原英文、未经 trim/OpenCC 的查询原中文、tags、topics。任何漂移均拒绝套用。代码复核曾发现只比较转换后中文的边界；新增“英國人/带空白原文漂移”失败→通过测试后收紧。它不改变查询、Source Records、sourceIdentity 或 Semantic Associations；保留原中文，并在派生事实中附原义、修正理由、证据和非真人认证级别。删除相应修正行即可撤销，不需改原词库或迁移用户记录。

正式完整卡、迷你卡、PiP 和新收藏摘要继续共用 precision；旧 groups/semanticGroups 只是兼容投影，仍保留原查询文本，不应被外部调用者误当作修正后的语义事实。旧收藏和用户手写释义不会被回写。

## 3. English / learn / run 等真实结果

[core-comparison.json](v0318/core-comparison.json) 与 [完整目标证据](v0318/target-results.json.gz) 保存真实前后输出，未用预期答案覆盖实际结果。

- **English**：默认仍为 n.英语、英格兰人（群体）；adj.英格兰的、英格兰人的、英语的，共5项。核心区上一版已被审核层修好，本轮没有把同样的截图宣称成新视觉效果；本轮修正的是其下仍错误的来源派生事实。语言能力在展开区已有可靠另一源显示，本轮使错误汇编也正确对应；特殊义仍折叠，原始资料可访问。
- **American**：语言方言记录不再归入“美国人”。保留真正的美国人、美洲人、形容词等独立来源，不凭中文相同赋予共同synset。
- **learn**：保留知识习得、学会技能/记忆候选、得知信息等原概念；核心真实文本为“习得”“学；学习；学会；背出；记住；记忆”“得知”“学习”。不是将每个中文近义词计为独立义；该长串及记忆/短语边界仍需来源语言审核，本轮没有擅自拆造或改写。
- **run**：保留奔跑、操作/管理、机器运行、软件执行、流动、延伸、持续、交通运营、竞选、刊登/播放等不同概念，名词得分、试验、时期、行程、拉丝等另组。仍有“奔；潜逃…”等不自然堆叠，未宣称全部已自然化。
- **preserve**：保护/保持/保存等动词先于名词；果酱、专门领域和保留地保留。record 名词/动词、bank 金融/河岸、object/light/set 等各独立来源及IPA保留。

未新增基础义或词性猜测；常用义数量没有通过凑近义词膨胀。核心完整性仅确认原正确资料未因本轮修正丢失，尚无全500词语义gold证明其基本义全部完整。

## 4. 首义排序实验与停止边界

旧逻辑将所有显式synset概念前置，确有 bank 的“岸；河边”先于“银行”、record 的“最高纪录”先于“记录”等学习排序疑点。尝试只在同译文中选优、保持主来源槽位后，真实全量对照发现 lead 的“用铅包”被提至动词首义，make/spring等也广泛重排；源顺序本身不能证明常用程度。

因此**该实验完全撤回**，保留 V0317 的排序与去重。没有把2个改善例子当作全词库安全性的证明，也没有为通过现有测试放宽断言。初步“主来源一律先行”的新增假设测试不再作为语言真值；用实际 lead 来源建立低频义不得新前置的回归（先失败、撤回后通过）。既有839项测试逐字未改。

本轮首义排序修复数0；bank/record等仍需可信频度与语义证据，不能宣称已解决。近义词通用去重/错误合并修复数0，保留V0317的来源与显示分离。American 的错误人群归属减少来自翻译修正，不冒充一次新的通用去重算法。

## 5. 编码、简繁与污染扫描

[encoding-audit.json.gz](v0318/encoding-audit.json.gz) 严格扫描568,129个构建文本字段、530,736个原始字段、1,571,987个原XML行及原StarDict编码；[10条候选明细](v0318/encoding-records.jsonl.gz)保留原文、位置、hash、类型和动作。

未发现 UTF8 解码失败、U+FFFD、意外控制符或所列mojibake模式。10条候选为call内嵌示例的HTML实体、reference字符实体示范、dusty中的R&B、underlined的HTML标签示例等；它们不是10条已确认乱码。原始许可数据保留，没有全局删除HTML/生僻字或AI猜字。call核心区仍通过原审核显示“称呼/叫/呼召”等，不直接渲染长来源例句。

新增1200轮淘汰压力回归覆盖OpenCC与身份缓存，保留 zh-Hans 中的“行程”“智慧齿”“子程序”；英文、代码和IPA不被转换。新增乱码修复0、错别字确认0、错误简繁转换修复0、词性修复0。0只指本轮确认/改写数量，不能证明全词库没有问题。

## 6. 全表中文/IPA保留与质量指标

| 固定集合 | 分母 | 有中文 | 有美IPA | 有英IPA | 双IPA |
| --- | ---: | ---: | ---: | ---: | ---: |
| 高频 token 3000 | 3000 | 2919 | 2958 | 2012 | 2012 |
| 高频 token 10000 | 10000 | 9276 | 9755 | 5310 | 5309 |
| NGSL | 2809 | 2803 | 2809 | 2111 | 2111 |
| NAWL | 957 | 951 | 955 | 649 | 649 |
| 历史 CET4 开发样本 | 113 | 113 | 113 | 90 | 90 |
| 历史 CET6 开发样本 | 116 | 116 | 116 | 84 | 84 |

中文存在率高频3000为97.30%，10000为92.76%；它们只是字符串可用/词条存在统计，**不是中文准确率或基本义完整率**。CET列表是113/116词开发样本，不是完整四六级大纲。

全10,888词原查询变化0、IPA变化0。500词来源反转投影不一致0、来源引用丢失0、外来归属0、核心原始标签泄漏0。原始正确义项结构丢失0；这不构成“新增误译全库为0”的语言认证。已审核9元组中未发现新误译；其余仍待核验。

| 质量计数 | 本轮结果 |
| --- | ---: |
| 来源明确的错误元组 / 受影响实例 | 9 / 11 |
| 实际纠正元组 / 实例 | 9 / 11 |
| 新增乱码 / 简繁 / POS修复 | 0 / 0 / 0 |
| 新增首义排序 / 错误合并 / 通用近义去重修复 | 0 / 0 / 0 |
| 仍待逐义语义核对的来源记录 | 10,765 |
| 保留 unresolved 关联 | 9,987 |
| 独立真人语言审校 | 0 |
| AI建议 / 核实采纳 / 拒绝 / 不确定 | 0 / 0 / 0 / 0 |

AI保持默认关闭，未启动、预热或请求Qwen/Ollama。没有用模型自评、关键词命中或跨源一致冒充语言正确率。

## 7. 性能、内存与边界

实际Apple M4、16GiB；独立headless Chrome156.0.8078.48，arm64，同一固定20词集合。旧版从确切Git基线只读构建，分别在4188/4186打开完整应用，使用相同静态数据与HTTP头；不再向当前应用额外注入旧模块来测旧版。审计/自动测试停止后逐次测试，无模型运行。

profile确认重复OpenCC与规范化来源身份存在纯计算重复；只缓存这两类字符串，不缓存可变投影/用户笔记。每类最多512项、512KiB估算UTF16键值；单项超过32KiB不入缓存，LRU淘汰。身份仍按原canonical语义计算，忽略原有contextPreferred，不引入短hash碰撞或语义ID。总估算字符串上限1MiB，Map对象开销另计。不同源记录仍有不同身份。

每版10个新Context冷查询、禁HTTP缓存；同Context每词热查5次，共50次：

| 查询+展示模型构建 | V0317实测 | V0318实测 |
| --- | ---: | ---: |
| 冷查询 p50 | 52.81 ms | 52.36 ms |
| 冷查询 p95 / 最慢 | 78.13 ms | 78.85 ms |
| 热查询 p50 | 1.33 ms | 0.96 ms |
| 热查询 p95 | 3.35 ms | 2.67 ms |
| 热查询最慢 | 3.94 ms | 3.20 ms |

热p95改善约20.2%，但**未达到约2ms目标**。冷p95增加约0.72ms（约0.9%），小样本下不宣称冷查询改善或统计显著性。逐样本、Chrome版本与条件见 [performance.json](v0318/performance.json)。查询窗口两版均无>50ms长任务。

100次20词轮转（含首次取资源）p50 9.23ms、p95 43.12ms、最慢 54.50ms；不等同50次同词热缓存。6次Playwright点击至首个可见中文p50 98.95ms、p95/最慢 198.40ms，含自动化轮询与往返，不能称为纯查询时间或用户声学延迟。

20词后诊断GC存活JS堆（旧/新）：18.58 MiB / 19.15 MiB，增加约0.57MiB；见 [memory.json](v0318/memory.json)。这是浏览器JS堆，不是RSS/16GB统一内存总占用，测试GC不是产品行为。没有承诺内存下降；有界缓存带来明确的小幅空间成本。CPU/RSS及长期多日负载未做本轮新基准。

Kokoro/ONNX、声线、音频缓存、取消与所有权代码未改；没有本轮真实试听、音频模型并发或声学延迟测量，不能用词典查询结果证明TTS性能。既有适用单测继续保护它们。

## 8. 浏览器验收与真实截图

全程仅工具创建的临时隔离Chrome，本地4186/4188及自制Canvas测试页；不接管个人Chrome/ChatGPT/桌面。网络路由只放行该本地origin，外网与模型请求0。未访问个人IndexedDB。

320/390/768/1100/1440：English/learn/run迷你与完整卡、双IPA、中文16px/400、无文档横向溢出；普通/展开义项真实截图保留。200%为临时测试Profile真实Chrome页面缩放（DPR2、CSS视口720），独立词卡可纵向滚动，长义项未通过删内容适配。不会声称全部正文能在一个屏幕内同时显示。

English默认5义、专门义展开、源记录资料访问、收藏后刷新、手写繁体笔记原文保留通过。美英IPA静态显示通过，不下载模型。OCR实际Tesseract读取自制Canvas，PiP内running/Children查词、快切、Escape、收藏单词/句子、冻结恢复、主路由切换、3次原生开关、停止轨道、重启、Worker故障恢复、父页面关闭子窗与不支持降级通过。没有用户真实屏幕选择器/视频站点、OS跨应用置顶长期可见性或手动VoiceOver验收。

结果：[视觉](v0318/after-browser.json)、[精确修正展开](v0318/after-corrections-browser.json)、[数据与来源流程](v0318/flow-browser.json)、[OCR/PiP回归](v0318/browser-regression.json)。均0页面异常、0外网请求。

| 内容 | 基线截图 | 最终截图 |
| --- | --- | --- |
| English 390px（核心视觉本就正确） | [before](screenshots/v0318/before/full-English-390.png) | [after](screenshots/v0318/after/full-English-390.png) |
| American展开 1440px | [before](screenshots/v0318/before/corrected-American-1440.png) | [after](screenshots/v0318/after/corrected-American-1440.png) |
| English语言能力展开390px（两版都可见，底层错误记录本轮修正） | [before](screenshots/v0318/before/corrected-English-390.png) | [after](screenshots/v0318/after/corrected-English-390.png) |
| run完整1440px | [before](screenshots/v0318/before/full-run-1440.png) | [after](screenshots/v0318/after/full-run-1440.png) |
| English320px | — | [after](screenshots/v0318/after/full-English-320.png) |
| 真实200%滚动内容 | — | [after](screenshots/v0318/regression/full-zoom200-scrolled.png) |
| 原生PiP查词 | — | [after](screenshots/v0318/regression/pip-running.png) |

已实际查看桌面、窄屏、200%滚动与展开图，保留原品牌、主题与16px常规释义；不是靠CSS变化宣称语言修复。

## 9. 自动测试、原数据与修改范围

最终 `npm test`：**115文件、847/847通过，0失败**，较839基线新增8项。`npm run typecheck` 两个TS配置通过；`npm run build`通过；`git diff --check`通过。旧jsdom有一条未实现scrollTo诊断，没有失败；浏览器页面异常为0。原有839项测试没有删除或修改断言。

新增回归：真实American/English原义保护与纠正、定义漂移拒绝、9元组记录/POS/标签/来源守卫、返回元数据隔离、1200次缓存淘汰与简繁/代码/IPA保护、转换前原文漂移拒绝、真实lead冷门义不新前置。关键错误先有失败，再验证修复。全量包括原有乱码、IPA/词形/来源顺序/unresolved、学习保存/复习/JSON备份、OCR/PiP及TTS适用测试。收藏与笔记另有真实浏览器刷新验证；不能称全量测试为人耳试听或全词库真人语言审核。

原public词库、许可文件、用户DB/schema、阅读材料/笔记/收藏/复习、OCR/PiP/Kokoro/Ollama、主题/图标均未修改；唯一App组件变更为版本号。没有新依赖、数据迁移、模型预热或用户资料上传。

运行时代码：

- `src/sense-corrections.json`、`src/sense-corrections.ts`：精确、可撤销、保留原证据的中文修正。
- `src/word-presentation.ts`：原身份建立后才应用规范化事实修正，不动Source Records。
- `src/meaning-policy.ts`：接收已匹配修正的分层元信息；原排序/去重原样保留。
- `src/chinese.ts`、`src/semantic-evidence.ts`：有界纯计算LRU缓存。
- `package.json`、`package-lock.json`、`src/App.tsx`：仅版本号0.3.18。
- `tests/v0318-corrections.test.js`：8项新增保护。

证据工具：`scripts/audit_v0318_quality.mjs`、`audit_v0318_encoding.py`、`prepare_v0318_visual_baseline.mjs`、`serve_v0318_baseline.py`、`check_v0318_{visual,corrections,flow,browser,performance,memory}.mjs`。本报告、来源说明、压缩审计输出/JSON与screenshots/v0318保存实际验收；大型临时源包、模型、dist与.test-tools不进Git。

## 10. 复现、未完成事项与停止边界

先 `npm test && npm run typecheck && npm run build`；`node scripts/prepare_v0318_visual_baseline.mjs`只读提取精确基线到任务忽略目录；分别运行 `python3 scripts/serve_v03101_qa.py`（4186当前）与 `python3 scripts/serve_v0318_baseline.py`（4188基线）。

将 `SENTENCEDOCK_PLAYWRIGHT` 指向既有Playwright模块，再运行本轮各check脚本；视觉/精确修正对照的旧版加 `SD_PHASE=before`。性能与内存单独顺序执行，避免审计负载；最后 `node scripts/audit_v0318_quality.mjs` 与 `python3 scripts/audit_v0318_encoding.py`。编码原始源扫描需要原hash对应的任务缓存；缺缓存会记录跳过，不能冒充扫描完成。工具不安装浏览器/依赖、不访问个人Profile、不下载模型。

剩余：10,765条来源记录尚待逐义语言核验；跨源一致可能共享错误上游。bank/record等首义排序、run/learn等不自然近义堆叠及真实短语边界、本库其他错译/POS错配与缺核心义仍未全面解决。部分English COW过宽“英国…”中文保留在原资料/审核层，不因本轮9元组改写所有同词记录。不能把准确性未知的资料强赋synset或靠AI删掉。

没有独立真人语言gold，无法给出整个500词的中文完全正确率或常见义完整率。热查询p95仍2.67ms，未达约2ms；物理音频、真实共享选择器、长期后台OCR+Kokoro并发和OS原生PiP可见性本轮未测。保留原功能优先于无证据扩大修正。
