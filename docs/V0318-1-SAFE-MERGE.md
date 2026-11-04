# SentenceDock V0.3.18.1 安全吸收与定向排序验收

日期：2026-11-04。正式基线 **30017db060b9ed67cc6871c6cdadf54ebd863a88**；分支 ui-hints-wip；开始时工作区干净。实验副本HEAD为1d5044e且有未提交成果，本轮仅只读查看，未写入、未合并或删除；所有备份保留。

本轮交付两类有来源守卫的**语境候选前置**，不是全词库排序改革。无上下文的hold/preserve保持正式版顺序；没有足够跨来源常用程度证据，不强改默认首义。没有新增翻译、义项、词典或依赖。

本报告所属提交的完整SHA可用 `git log -1 --format=%H -- docs/V0318-1-SAFE-MERGE.md` 取得，交付消息同时给出；不在报告中伪造包含自身的hash。产品标识V0.3.18.1，内部npm使用合法SemVer构建元数据0.3.18+safe.1。

## 1. 为什么不整体合并实验版

实验版按来源条目义项数、来源族和条目位置排序，混有已被正式版撤回的全局synset顺序实验。此前实测500词中266词展示变化、212词第一条含义变化；lead动词变成“用铅包”，make变成含糊的“制”。它还缺少正式版转换前原中文守卫，审计旧展示路径指向fa1f0a6，性能旧版注入与当前版共驻，均不能直接用于本轮合并。

本轮没有merge/cherry-pick，没有复制实验src或三个运行时文件；`meaning-policy.ts`、`meaning-ranking.ts`、`sense-corrections.ts`逐字保持正式版。没有sourceDisplayTotal、按中文长度/来源数量/synset数量排序，也没有AI频度推断。

## 2. 实际吸收的安全内容

仅吸收null-record范围测试中正式版尚未专门覆盖的“其他词头不可命中”和“缺record时英文定义也必须一致”，并有正向控制。已有sourceRecord精确匹配、原中文漂移、lead、来源与手写释义保护全部保留，未改旧测试预期。

补充准确分母：冻结500词中 **484词有本次中文查询来源记录，16词没有该类记录**。无记录词仍可能有英文资料或IPA；484不等于484词中文准确。16词名单保存在 [audit-summary.json](v03181/audit-summary.json)，未移除失败词或缩约/OCR残片来抬高比例。

实验版的排序运行时代码、缓存、旧基线/性能工具没有吸收。验证工具复用的是正式项目自己的V0318版本，新工具均指向本轮目录。

## 3. hold依据、触发范围和拒绝边界

本地Simple Wiktionary `simple:hold:verb:0` 明确将hold描述为把物品放在手中并保持在那里，标签transitive；中文Wiktionary当前精确源记录为“抓，拿，持”，同为transitive。EWN也有hands/grip的独立定义。这支持字面手持候选，不支持所有语境永久优先抓持。

新审核元数据固定原始sourceIdentity、词性、标签组、英文义项ID/定义/标签；只有它们仍匹配才进入候选前置。只处理已核对的book/pen/bowl物体名词和明确的 `in my/your/his/her/our/their [left/right] hand(s)` 结构，且hand(s)结束该句/分句。book来自现有Simple实体定义，pen、bowl来自现有Simple/EWN例句；不对未知名词自动推断实体性。

普通字面手持例子会将已有 `vt. 抓，拿，持` 前置；保持状态、容纳、持有、预约、拘留等原语义均保留。原始hold词条、来源顺序和关联不改。

以下不触发：无上下文、仅“I hold the book.”、抽象power/future、未知物体、hand luggage/hand-me-down、重复出现hold、来源漂移或英文资料缺失。`hold true`继续使用原有可靠语境候选“合适；适当；适用”。不为满足本轮目标破坏该正确行为。

## 4. preserve依据与默认顺序决定

Simple `simple:preserve:noun:1` 明确定义fruit preserve为jam-like食物；中文已有独立“果酱”来源。只有紧邻的 `fruit preserve` 且后接单数系词is/was才前置果酱候选，避免将“Will fruit preserve its color?”这类主语+动词误判成名词。

默认动词保持“保持；维持”在前。现有PWN语料标注中该概念count21，保养/保存等概念count9，而单独安全保护概念count0；这不是跨来源统一词频，也不能证明保护义应永久先行。词典又有“避免腐坏或损失”的通用学习定义，故保留保护、保存、保留、维持等不同原义，未选定一个永久答案。

中立名词顺序也不改：私人渔猎场/保留地、专属活动领域、果酱、腌菜/泡菜仍是独立资料。对果酱/糖煮水果食物、动物保留地、专属领域的英文证据分别保留；未将领域义自动前置至所有语境，也未把不同名词语义合并。已有中文缺“蜜饯”等精细表达时不凭英文自动新造译词。

## 5. 源身份与显示投影

新增 `rankReviewedContext` 只在已生成precision的core中移动一个已有concept及其组；其余成员保持原相对顺序，各层级不变。它不改Source Records、Semantic Associations、evidenceGroups或原始DictionaryResult，不把unresolved升级，不赋新synset，不凭同中文合并。

所有完整卡、迷你卡、PiP和新收藏摘要仍通过同一个buildWordPresentation/precision结果。无匹配直接返回原投影；未知/歧义/重复词不强推候选。无用户动态缓存；只有两个静态审核规则及预编译正则。

来源中文、英文定义或标签变化时拒绝套用；删除对应审核行即可撤销局部前置。独立代码复核实测21个边界以及冻结输入、成员完整、确定性，未发现剩余阻断；这不是独立真人语言审校。完整来源与许可：[SOURCES.md](v03181/SOURCES.md)。

## 6. 正确基线500词验收

准备工具只读从精确30017db提取本轮基线；审计开始逐文件核对基线src与Git对象，还要求正式public资产相对该基线无变化。未使用实验旧baseline、V0317缓存或旧构建目录。固定词表沿用正式版500词，前后均走真实索引/词形/词典/英文资料流程。

| 指标 | 本轮结果 |
| --- | ---: |
| 固定样本 / 有中文查询来源记录 / 无此类记录 | 500 / 484 / 16 |
| 中立查询展示结构或顺序改变 | 0词 |
| 中立查询首义改变 | 0词 |
| 新增 / 减少的投影概念 | 0 / 0 |
| 来源记录 / 语义关联变化 | 0 / 0 |
| unresolved关联 / IPA变化 | 0 / 0 |
| 手写释义 / 原始查询变化 | 0 / 0 |
| 来源引用成员变化 / 来源反转投影不一致 | 0 / 0 |

逐词前后核心投影：[comparison.jsonl.gz](v03181/comparison.jsonl.gz)。这些是工程不变量，不是中文准确率或独立语义完整率。

另跑14条明确/歧义语境对照，其中4条产生预期显示变化（2词头、2类结构），其余10条不变。没有新增/删除来源或义项、改手写释义。变化清单：

| 词 | 自制回归句 | 基线第一候选 | 本轮第一候选 |
| --- | --- | --- | --- |
| hold | I hold the book in my hand. | 使保持某状态；保持；维持 | 抓，拿，持 |
| hold | We hold a bowl in our right hands. | 使保持某状态；保持；维持 | 抓，拿，持 |
| preserve | A fruit preserve is on the table. | 保持；维持 | 果酱 |
| preserve | This fruit preserve was delicious. | 保持；维持 | 果酱 |

逐组详情：[contexts.json](v03181/contexts.json)。不存在未解释的中立首义变化。表中preserve从动词组变为有明确名词结构支持的名词组优先，不是将所有preserve都改为果酱。

## 7. 指定词条与原功能保护

- lead动词仍以“带领；引导；引路”开头；“用铅包”保留而不前置。make仍以“作；做”开头，不退化成“制”。
- run的跑步、经营、机器运行、软件执行、流动等显式来源概念均保留；learn学习/学会、得知、记忆等不同来源概念保留，没有将近义中文强并成同义身份。
- English核心五项不变；American的人群与美式英语义分开；原9条精确中文修正与原中文漂移守卫未动。
- bank金融/河岸、record记录/最高纪录及名词/动词均保留。中立首义沿用基线，回归只证明未扩大变化，不将其当前顺序认证为最优频度排序。
- 500词美英IPA结果不变；原多读音、词形、Kokoro/ONNX、音频缓存、语音所有权和OCR/PiP生命周期均未修改。
- 数据库/schema、旧收藏、笔记、复习和JSON格式均未修改。浏览器另验证新hold/preserve收藏的中文与原句刷新保留；手动繁体释义沿用原测试和真实浏览器流程保留原文。

## 8. 自动验证

最终全量 **116文件、878/878通过、0失败**；原847项不改，新31项覆盖局部语境、拒绝边界、null-record、源漂移与指定词条。TypeScript两个配置通过，正式构建通过，git diff --check通过。jsdom仍有原scrollTo未实现诊断但无失败；真实浏览器页面异常0。

两条功能在实现前有实际失败；随后又通过失败测试暴露并收紧抽象hand表达、hand复合词、fruit主语动词等错误。初次测试把hold true误期望为中立首义，但基线已正确处理true；依据已有英文定义与基线结果纠正该新测试，未更改既有正确测试或为产品错误放宽断言。

测试资料从确切30017db重新生成并与初始fixture逐字节一致。全部结果与必要红绿证据见 [test-results.txt](v03181/test-results.txt)、[typecheck-results.txt](v03181/typecheck-results.txt)、[build-results.txt](v03181/build-results.txt)、[red-green.txt](v03181/red-green.txt)。

## 9. 隔离Chrome验收与截图

工具新建临时headless Chrome156.0.8078.48，只允许本项目4186/4188及自制Canvas；不接管个人Chrome/ChatGPT，不使用全局键鼠或实际桌面捕获，不访问个人学习DB。模型/外网请求0，不下载模型、不启动Qwen。

320/390/768/1100/1440：hold/preserve前后迷你和完整卡、核心顺序、16px/400、键盘Tab/Shift+Tab/Escape、无横向溢出。另保留English/learn/run词卡和所有五视口回归。200%使用真正Chrome页面缩放（临时Profile，DPR2、CSS视口720），hold/preserve核心内容可在面板内滚动，无横向溢出。

真实Tesseract从授权的自制Canvas读取手持句与fruit preserve句，进入真实Document PiP后点词分别显示“vt.抓，拿，持”和“n.果酱”。OCR旧流程、PiP三次开关/冻结恢复/快切/焦点与Escape/轨道停止/Worker替换/父页关闭/不支持降级通过。未改其实现。

两词均通过迷你卡快捷收藏，刷新后词库中文及原句对应正确；原English收藏与手动繁体笔记流程也通过。结果文件：

- [前后上下文词卡](v03181/after-context-browser.json)
- [各视口和原词卡](v03181/after-browser.json)
- [收藏与来源](v03181/flow-browser.json)
- [原生PiP与OCR](v03181/browser-regression.json)
- [新候选刷新及200%](v03181/saved-browser.json)

| 截图 | 修改前 | 修改后 |
| --- | --- | --- |
| hold完整390px | [before](screenshots/v03181/before/context-full-hold-390.png) | [after](screenshots/v03181/after/context-full-hold-390.png) |
| preserve完整1440px | [before](screenshots/v03181/before/context-full-preserve-1440.png) | [after](screenshots/v03181/after/context-full-preserve-1440.png) |
| hold迷你320px | [before](screenshots/v03181/before/context-mini-hold-320.png) | [after](screenshots/v03181/after/context-mini-hold-320.png) |
| preserve迷你390px | [before](screenshots/v03181/before/context-mini-preserve-390.png) | [after](screenshots/v03181/after/context-mini-preserve-390.png) |
| PiP内查词 | — | [hold](screenshots/v03181/regression/context-hold.png)、[preserve](screenshots/v03181/regression/context-preserve.png) |
| 200%实际缩放 | — | [hold](screenshots/v03181/saved/context-hold-zoom200.png)、[preserve](screenshots/v03181/saved/context-preserve-zoom200.png) |
| 刷新后词库 | — | [390px](screenshots/v03181/saved/saved-context-390.png) |

已实际查看窄屏/桌面核心卡截图；主题、图标与排版未改。headless测试不证明OS跨应用置顶可见性、真实系统共享选择器或VoiceOver人工体验，也不等于人耳试听。

## 10. 同条件性能

实际Apple M4、16GiB；Chrome156 arm64；分别使用30017db真实完整构建和本轮构建，两个相同HTTP头的本地服务。未向当前应用注入旧模块。每版10个新Context冷查询（HTTP缓存禁用）、同词50次热查询；无OCR/AI/测试负载并跑。

| 查询+展示构建 | 基线30017db本轮实测 | 本轮修改后 |
| --- | ---: | ---: |
| 冷p50 | 51.72ms | 55.05ms |
| 冷p95/最慢 | 77.38ms | 79.56ms |
| 热p50 | 0.93ms | 0.92ms |
| 热p95 | 2.66ms | 2.73ms |
| 热最慢 | 2.97ms | 3.02ms |

历史78.85/2.67ms只是旧报告，不用于替换本次实测基线。最终冷p95增加约2.18ms、热p95增加约0.065ms；样本小，不能宣称性能提升或统计显著回归，亦未见数量级恶化。逐样本、最长值及条件见 [performance.json](v03181/performance.json)。两个查询窗口均无>50ms长任务。

20词后诊断GC存活JS堆：基线19.21MiB，本轮19.16MiB；差异很小，不宣称内存优化。这是JS堆，不是RSS/统一内存总量。没有新动态缓存，原512项/512KiB两个缓存原样保留。实际语音声学延迟与OCR+Kokoro长期并发本轮未测，不能用字典指标代替。

## 11. 文件、复现与剩余限制

运行时：新增 `src/context-ranking.ts`（约2KiB）与 `src/context-ranking-reviews.json`（约3KiB）；`src/word-presentation.ts`仅新增导入及precision包装两处。原全局排序、语义融合、源身份和中文纠错实现未改。package两文件仅版本元数据，App仅产品版本文案。

测试：新增 `tests/v03181-safe-ranking.test.js`、`tests/fixtures/v03181/source-results.json.gz`；原测试未覆盖或替换。

工具：`scripts/prepare_v03181_baseline.mjs`、`audit_v03181_safe.mjs`、`serve_v03181_baseline.py`、`check_v03181_{context,visual,flow,browser,saved,performance,memory}.mjs`。文档与证据在本报告、docs/v03181及screenshots/v03181；实验目录、原报告、词库许可、备份目录不变。

复现顺序：运行基线准备工具；`npm test && npm run typecheck && npm run build`；运行500词审计；启动 `serve_v03101_qa.py` 与本轮baseline服务。将SENTENCEDOCK_PLAYWRIGHT指向已有Playwright模块，依次执行各check脚本；前后context截图旧版用SD_PHASE=before。性能/内存单独顺序执行，避免并发负载。工具不自动安装依赖或下载模型。基线src及public资产不一致会直接拒绝对照。

限制：仅支持已核对的字面物体和结构，其他真实抓持语境及held/holds/preserves等词形仍沿用原排序/词形逻辑；不是新增通用词义消歧。preserve不满足明确名词结构时保留候选及中立顺序。无上下文默认首义是否最适合初学者仍待语言审校；没有独立真人gold，不能给484词语义准确率。没有声学试听、长期CPU/电池、真实视频站点或OS置顶测试。

本轮没有推送、部署、收费API、个人数据库清理或实验副本写入。最终SHA和工作区状态见交付消息。
