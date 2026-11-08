# V0.3.37.1 语境释义补救与预热资源审查

## 结论与范围

本轮交付通过工程回归的**有限安全修复**，不宣称全部语义验收通过。原9条问题中8条确认存在普通语境下的显示/优先问题，1条的唯一目标解释有争议；安全修复2条词性与首义（record、use），另外隔离1个已证实错译对应的2条独立来源记录。其余6条确认问题和1条争议排序仍待解决。

独立新集没有证明广泛语义提升：36条前后均为0条正确确定语义、7条合理候选、0条错误确定、29条证据不足；默认首义适合24条、不适合9条、无法判断3条，前后不变。不能把“没有确定声明”称为“没有语义错误”。只保留经验证有效的语法槽及资源生命周期修复，没有接入更激进的消歧或AI改词义。

基线：`2988757bc91587e476135ef2ac9c1e5a91e1efd4`，`ui-hints-wip`，启动时工作区干净。本轮所有修改均产生于该基线，没有覆盖用户未提交修改。模型、声线、音素转换、ONNX、原始词典/IPA、OCR/PiP结构、主题与学习schema未改。仅更新产品版本展示与private package version至V0.3.37.1。

验收实际运行于2026-11-07至11-08。本报告是开发助手审核及有限官方来源交叉核对，不是独立真人/语言专家认证；不以AI自评分或测试关键词计数代替语义准确率。

## 旧24条样本的原句与逐项结果

原11/9/4直接读取`docs/v0337/scenarios.json`和`developer-review.json`，没有重建参考句。完整raw、detail、sourceRecords、原始IPA及不可变hash在[v0337-1/before.json.gz](v0337-1/before.json.gz)与[after.json.gz](v0337-1/after.json.gz)。9条的完整词形、原首义/词性/读音、原英文定义、原中文、来源身份及核对链接见[legacy-nine-review.json](v0337-1/legacy-nine-review.json)。

|ID|原句／点击词|原分类|before首义/词性 → after|
|---|---|---|---|
|01|My sister will read the schedule tomorrow. **read**|原首义合适|verb 看；读；阅读 → verb 看；读；阅读|
|02|She has already read the final report. **read**|原首义合适|verb 看；读；阅读 → verb 看；读；阅读|
|03|Please record the number before you leave. **record**|原问题|noun 最高纪录 → verb 记录|
|04|My brother bought a record at the market. **record**|原问题|noun 最高纪录 → noun 最高纪录|
|05|The metal pipe contains lead. **lead**|原问题|noun 领先 → noun 领先|
|06|The guide will lead the group outside. **lead**|原首义合适|verb 带领；引导；引路 → verb 带领；引导；引路|
|07|Wind the small clock before dinner. **wind**|原问题|noun 气流；风 → noun 气流；风|
|08|The wind blew across the empty field. **wind**|原首义合适|noun 气流；风 → noun 气流；风|
|09|She will present her work after lunch. **present**|原首义合适|verb 展出；展示；展览；演示；示范 → verb 展出；展示；展览；演示；示范|
|10|The present was wrapped in green paper. **present**|原问题|noun 当今；现在；目前 → noun 当今；现在；目前|
|11|They live beside the river. **live**|原首义合适|verb 住；居住于 → verb 住；居住于|
|12|Please close the gate behind you. **close**|原首义合适|verb 关；关上；关闭；闭 → verb 关；关上；关闭；闭|
|13|There is no use in waiting outside. **use**|原问题|verb 用, 使用, 应用 → noun 作用；功能；机能|
|14|We use a different entrance on weekends. **use**|原首义合适|verb 用, 使用, 应用 → verb 用, 使用, 应用|
|15|They run a small family hotel near the sea. **run**|原问题|verb 奔跑；跑；跑步 → verb 奔跑；跑；跑步|
|16|We learned the truth from her letter. **learned**|原问题|verb 习得 → verb 习得|
|17|The boat was tied to a tree on the river bank. **bank**|原首义合适|noun 岸；河边 → noun 岸；河边|
|18|Hold the handle in your left hand. **hold**|原问题|verb 使保持某状态；保持；维持 → verb 使保持某状态；保持；维持|
|19|She handed the notebook to her younger brother. **She**|原首义合适|pron 她。 → pron 她。|
|20|The teacher asked him to wait outside. **him**|原首义合适|pron 他（he 的宾格） → pron 他（he 的宾格）|
|21|They read before dinner. **read**|保留候选|verb 看；读；阅读 → verb 看；读；阅读|
|22|The lead was missing. **lead**|保留候选|noun 领先 → noun 领先|
|23|Wind the final section. **wind**|保留候选|noun 气流；风 → noun 气流；风|
|24|We will read is the name of the workshop. **read**|保留候选|verb 看；读；阅读 → verb 看；读；阅读|

### 9条问题根因

|ID|分类|核查与处理|
|---|---|---|
|03|C|明确命令式被旧词性回退忽略，noun错列在verb前。 新增通用礼貌命令槽，优先已有verb记录；不声称确定唯一词义。 **已修复词性与首义**。|
|04|B/E/G|bought a record通常指唱片，但仅凭此句不能排除购买资料记录；唯一音乐目标本身需保留候选。另查实球队胜负定义的最高纪录为错译，与本句消歧是两回事。 精确隔离两条错译来源；合法最佳成绩义保留，未强推唱片首义。 **仍有排序问题，唯一目标有争议**。|
|05|B|metal pipe明确指金属铅，noun正确但领先义排在前。现有义项与读音关联不足，不能只凭同词性关联。 保留候选，未写metal字符串特例。 **未解决义项排序**。|
|07|C|句首裸命令Wind没有modal或Please/Do not前缀；旧系统仍优先noun风。泛化裸命令会把标题和片段误判。 未扩大为无可靠句法证据的裸命令识别。 **未解决裸命令词性**。|
|10|B|wrapped in paper指礼物；名词与重音判断可正确，但不等于在同词性内完成语义选择。 礼物合法义仍保留，未伪造唯一选择。 **未解决义项排序**。|
|13|C|There is no use in…的名词槽未识别，verb用被错误前置。 新增带限定词与介词补语的existential名词槽，优先已有noun作用；不新增中文。 **已修复词性与首义**。|
|15|B|run a hotel为经营；系统verb正确，跑步首义不适合当前句。 不凭宾语有限列表硬编码经营翻译；候选仍在。 **未解决义项排序**。|
|16|B|learned原形与verb关联已有，from letter/truth表示得知，而非习得技能；并非过去式还原失败。 保留合法得知候选，不改原始词形或义项。 **未解决义项排序**。|
|18|B|hold the handle in hand指抓持；旧有限语境排序未覆盖此结构，保持状态首义不适合。 保留已验证旧hold规则，不增加handle测试句特例。 **未解决义项排序**。|

分类沿用用户A–G。03/07/13主要为C词性槽；05/10/15/16/18主要为B合法义项顺序；04为B/E/G，另查实F来源译义不一致。没有证据把全部问题归咎词形还原，也没有将每条都统计为数据错误。

有限外部核对采用官方Cambridge/Oxford公开索引及少量公开语义说明：record的记录/唱片、lead金属、wind上弦、present礼物、use名词功能、run经营、learn得知、hold抓持。[各链接与读取限制](v0337-1/legacy-nine-review.json)随逐项记录保留。Cambridge直连返回403，不能声称读取了完整页面；公开官方搜索索引支持这些区别。未将商业词典译文、例句或音频导入项目。正式投影仍只使用已有合法词典；没有新增外部词库或许可证。

### 两条精确错译隔离

真实定义`the number of wins versus losses and ties a team has had`描述球队胜负平记录；COW及编译资料把它配为“最高纪录”。不能据此证明某队取得最佳成绩。原中文与定义不相符，不应继续当作已认可中文义。

- KOReader编译：`https://github.com/DanielGregorini/koreader-dicts/releases`；record noun来源记录`910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:record:noun:1`，无synset字段，`semanticGroup=pwn3:13596986-n`。
- COW：`https://omwn.org/omw1.html`，`sourceSynset=13596986-n`，无recordId，独立来源身份。

仅在词头、词性、来源、recordId/synset/group、英文定义、原中文、tags/topics全部符合时进入既有review层；`correctedMeaning`仍为原文且仅作隔离记录，**没有写入未经审核的新译文**。原raw及来源记录未删除，未合并身份。

独立正确`00063014-n`（已见最佳/最差成绩定义）的“最高纪录”仍合法保留。隔离错误义后，既有展示去重将这个合法义从common移回core，因此无上下文首义文字依旧可能是“最高纪录”。不能把来源治理写成已经修复全部record语境排序。

## 共性实现与读音边界

`Selection.sentence`沿用原链路，经原词形、precision和来源读音，再由contextual-match派生展示与朗读参数。新增：

1. 明确Please/Do not命令式只优先已有verb词性；There is no/a/some…+介词补语只优先已有noun。
2. 不把同词性当作同语义，`senseMatched=false`继续保留。只有既有可信来源的词性/读音绑定满足条件时才选读音；不改任何IPA音素。
3. 命名标题、重复目标、缺上下文保持弃判；对新槽限制单句、不跨冒号/分号/换行。代码审查及历史wind标题片段曾重现误判，先加失败测试再收紧。未把裸命令一律判断为动词，避免用片段/标题刷分。
4. 所有入口共用同一word-presentation；不在迷你卡、完整卡或PiP另建查词规则，也不让语境结果回写中立词典缓存。

03 record新选词典动词UK `/ɹɪˈkɔːd/`；13 use新选名词而非动词读音；12 close原首义已对，补了命令式读音证据。**IPA文字关联、Kokoro收到音素与人耳听辨是不同验收**，真实模型已跑，但音质与目标读音的真人听辨仍待审核。

## 新冻结样本与历史回归

[holdout.json](v0337-1/holdout.json)共36条；SHA256 `11a34cd046dcd69ec80532b11a1de1633bf4c3d52662e426680ec078d337e7ca`。另一开发助手在读取当前规则/查询前，基于已有许可来源的`docs/v0321/cases.json`义项锚与人工编写测试句冻结，不是独立真人金标准。覆盖动词、复杂词性、不规则词形、同形词、短语、长句、字幕和轻微噪声。

主实现初次代码冻结后预览过元数据与H01。**严格未见组35条与H01分开**。后续因只读代码审查、旧历史标题片段及旧9条的来源错译作安全收紧，保留所有冻结hash与三轮复核，不冒称一次盲测、不根据新集逐条改规则。见[freeze-notes](v0337-1/freeze-notes.md)与[逐项审核](v0337-1/holdout-review.json)。

|集合|正确确定语义|合理保留候选|错误确定语义|证据不足|无法核实|首义适合/不适合/不确定|
|---|---:|---:|---:|---:|---:|---|
|全部36 before→after|0→0|7→7|0→0|29→29|0→0|24/9/3 → 24/9/3|
|严格35 before→after|0→0|7→7|0→0|28→28|0→0|23/9/3 → 23/9/3|
|预览H01|0|0|0|1|0|1/0/0|

新集中H20仅noun→verb词性更合适，但clock winding所需义项仍未选中，不能计为正确语义；H12来源隔离后首义仍不适合，不能计为修复。H30/H31语义较清楚而读音仍模糊，分别记录语义证据不足与合理读音候选，不混进“正确确定”。

另回归历史262条记录（261个唯一语境）：v0321、v03224、v03226、v0330、v0333、v0337。全部原始查询、details、来源、未决关联、IPA与手写不变量逐项相同；展示变化在[changes.json](v0337-1/changes.json)。旧24自动IPA/词性类别为5正确确定、3仅显示、4候选、11不足、1未核实、0错误确定。这不是13条首义适合的语义统计，更不能替代独立36条结果。

## 中立查询与来源/用户数据保护

- 实际10,890条原始查询与当前正式HEAD冻结hash完全相同。
- 冻结500词加分层扩展及词形共648个展示；**仅record、records**两项目标精确来源投影变化，首义中文文字均未变，其余完整precision相同。
- 两项内所有其他完整concept保持，合法`00063014-n`的身份/中文/POS/定义/来源/顺序等完整对象保持，仅允许既有去重产生的common→core及对应label/reason变化。两条错误source进入review，来源成员0丢失。
- raw来源变化0、未决关联变化0、IPA变化0、手动释义变化0。没有修改dictionary资产、IndexedDB/schema、个人收藏/笔记/复习，也未操作实验副本。
- 报告[lexicon-final-summary](v0337-1/lexicon-final-summary.json)、[完整变化](v0337-1/lexicon-final.json.gz)。旧compact审计的neutral精确hash因目标隔离按设计失败；只对record使用脚本已有review-word选项，并由上述更严格来源/完整concept对照独立限定，未跳过其余词。

## 预热内存审查与安全调整

详见[RESOURCE-REVIEW.md](v0337-1/RESOURCE-REVIEW.md)及原始阶段数据。磁盘约88MiB的q8模型经JS/ORT/WASM/session/线程运行时驻留，RSS不是文件体积；没有同一时刻多个speech模型的证据，也没有足够数据把历史715MiB逐项归因或证明永久泄漏。

同一短探针：授权未准备→预热完成，旧RSS1200.8→1764.4MiB，新1202.2→1981.2MiB，阶段窗口1128/1046ms、CPU下界3.19/3.13秒。此处模型夹具与系统页面分配造成构建间变动，不能把两次差值当作修复退化/改善的稳定估计。

实际缺陷是关闭preload只停止排队，未销毁模型Worker。修复后350ms观测仍可能存活，到2500ms语音与ORT子Worker均已close，RSS1941.0→1658.0MiB；缓存双口音播放无新Worker/推理。旧版此时仍驻留。再做一次关闭/重开循环，0→1→0得到验证，RSS并未回到最初基线，**不声称物理内存全部释放或长期无泄漏**。

新建或未明确保存preload的偏好默认关闭；已有明确true保留，用户主动选择下载并自动准备仍打开。关闭空闲准备、撤销授权或切系统引擎释放当前语音Worker，但保留下载缓存和全部音频缓存。未缓存新文本可按需再加载；旧Worker迟到onerror不能误伤新实例。没有在主页面隐藏时自动卸载，避免破坏PiP；没有猜测8GB的阈值或改声线/模型。

### 调度性能（不是声学首声）

每条件n=8；相同本地模型、4线程、US/UK、普通词/句；冷为fresh page，允许空闲为固定1300ms窗口。p50中点均值，p95最近秩。主页面观测长任务0；32条PCM摘要相同。

|条件|before p50/p95 ms|after p50/p95 ms|
|---|---|---|
|冷首次点击→start|2700.43 / 4040.50|2712.43 / 4167.43|
|允许空闲后点击→start|1811.69 / 3720.13|1829.92 / 3733.33|
|冷组内存复播|0.60 / 0.85|0.58 / 0.72|
|允许空闲组内存复播|0.55 / 0.67|0.56 / 0.67|

本轮没有证明首次推理更快，仍需数秒；资源策略不是速度宣传。真实长句本轮US/UK提前准备分别5175/5215ms后，点击调度3.91/3.71ms且观察到自然ended；不能隐去预生成耗时。实际词卡新record双口音调度1149.68/751.84ms，未伪装为即时播放。

资源生命周期探针与冷启动基准场景不同：各24次调度，包括8新生成、8缓存、关闭/重开、OCR/PiP和模拟后台，详细分组数据见资源报告。系统已有约750.69MiB swap，采样未增加；整机compressed/pages不能归因全部给本应用。没有8GB设备、数小时内存压力或外部物理首声测量，人耳自然度未验收。

## 3条残留混合字幕

原1280×220 PNG由V0335原始44帧ZIP抽取，未重绘。使用真实本地Tesseract eng识别，固定ROI `x0,y0,w1280,h220`，保留raw、字符框、行置信度、过滤证据、SHA与真值。这是字符级残留复核，不冒称自动ROI/真实视频选择器测试。

|样本|原中文|实际中文行被OCR误写|过滤结果/原因|英文|
|---|---|---|---|---|
|14-mixed2|他们的花园开满玫瑰。|fbf IRIE EFF HIER.|未被排除；大写比0.786、近方形字符比0.429未同时满足既有安全条件|逐行真值完全保留|
|22-serif2|她哥哥修好了自行车。|HEF SHELF T BITE.|未被排除；大写比1.000、近方形字符比0.308未同时满足既有安全条件|逐行真值完全保留|
|32-mixed4|他们已经阅读了报告。|ff IELFEET HE.|未被排除；大写比0.818、近方形字符比0.455未同时满足既有安全条件|逐行真值完全保留|

本轮3/3仍漏筛、英文误删0；这是从历史失败中挑出的分母，不能当作全44帧的新成功率。未为这3条放宽阈值，以免把难英文筛掉；OCR算法本轮未改。[原图](v0337-1/mixed/14-mixed2.png)、[before原始结果](v0337-1/mixed-before.json.gz)、[after原始结果](v0337-1/mixed-after.json.gz)。与Kokoro并行的真实OCR请求有11次和推理区间重叠（含locate/recognize），并非11fps或长期吞吐保证。

## 浏览器与实际截图

独立headless Chrome156临时Profile/BrowserContext，仅本任务127.0.0.1双端口，不连接私人Chrome。final after-dist来自最终正式构建；旧before-dist为原HEAD。所有网络路由只允许当前回环origin；页面错误、控制台真正错误、静态资源错误、外部请求均0。Tesseract `Estimating resolution`另列诊断，不冒充JS错误或静默隐藏错误。

真实操作覆盖阅读、迷你/完整词卡、24条旧语境、11次单词点播、2次完整句子双口音、44条既有语音路径、真实Canvas→OCR、原生Document PiP、焦点/Escape、收藏2条刷新、复习、JSON幂等合并后字段读回、热离线。**备份测试是同库幂等合并，不是删除数据后的缺失恢复**；未清空数据库。

|视口|结果/证据|
|---|---|
|320|[完整卡](v0337-1/screenshots/final-full-320.png)、[长手写释义](v0337-1/screenshots/final-long-note-320.png)：无横向溢出，固定底栏与滚动区边界正常|
|390|[完整卡](v0337-1/screenshots/final-full-390.png)、[迷你卡](v0337-1/screenshots/final-mini-390.png)|
|768|[截图](v0337-1/screenshots/final-full-768.png)|
|1100|[截图](v0337-1/screenshots/final-full-1100.png)|
|1440|[截图](v0337-1/screenshots/final-full-1440.png)|
|200%|[截图](v0337-1/screenshots/final-zoom200.png)，仅临时测试Profile缩放；卡内内容通过独立滚动查看，未改个人设置|

record：[修改前](v0337-1/screenshots/before-before-03-record.png) → [修改后](v0337-1/screenshots/final-after-03-record.png)。

use：[修改前](v0337-1/screenshots/before-before-13-use.png) → [修改后](v0337-1/screenshots/final-after-13-use.png)。

[未修复lead](v0337-1/screenshots/final-after-05-lead.png)、[未修复present](v0337-1/screenshots/final-after-10-present.png)明确保留失败证据。[真实PiP](v0337-1/screenshots/final-new-pip.png)可点词和共享音频/收藏；仅证实浏览器文档与操作，macOS置顶/实际屏幕选择器及真实后台节流未认证。未更改UI配色/品牌。

### 词典查询性能

同一隔离Chrome、10个固定词，cold每词新context首查n10、hot n50，另连续120查询；无OCR/音频重叠。冷保留OS缓存，不能当完全磁盘冷机。`dictionary-performance.json`含分母、max、堆与网络。

|模式|cold p50/p95 before→after ms|hot p50/p95 before→after ms|GC主堆 before→after MiB|
|---|---|---|---|
|有上下文|74.95/78.97 →72.52/79.60|1.08/3.36 →1.14/3.39|19.90→19.93|
|中立|73.89/82.41 →75.45/83.79|0.95/3.18 →0.98/3.16|19.80→19.81|

两模式长任务0；连续120后主堆约20.07/19.93MiB，无无界新增缓存证据。完整文件一致性已验证：当前dist与最终隔离浏览器验收副本逐文件hash一致，见build-consistency.json。单次短测不足以断言任何微小差异显著或长期无泄漏。

## 失败测试、代码审查与最终工程门槛

先记录旧真实失败，再修复：语法槽5条失败、标题所有格/系词4条失败、跨冒号分号3条失败、资源5条失败及明确授权准备的UI失败，均保留日志。新增精准源隔离与三种上游漂移保护。

旧`v0320-3`的record快照含上述两条错误core记录，最终全量曾1失败。没有删除测试或修改冻结fixture；只更新record分支：错误记录进review，其他完整concept/原始来源/未决关系/IPA/手写保持；合法独立最高成绩义仅允许去重衍生层级变动。其余12词完整precision相等断言原样。最初新增测试曾无依据要求中立首义变“记录”，已改为实际应保护的来源不变量并记录该测试设计错误；不将其包装成产品成功。

只读代码审查发现的空断言已补强，合法`00063014-n`不再被整体跳过；源ID/定义/原中文漂移均不触发目标纠错。最后已检查实际diff，无无关主题、OCR/PiP、模型及学习数据改动。首次暂存检查发现终端日志末尾多余空行，归档仅规范EOF为单个换行；原始终端日志仍在任务测试目录，测试内容不变。最终cached diff检查通过后才提交。

- 全量Vitest：**136文件，1216/1216通过，0失败**；较1188基线新增28条。jsdom仍打印已知`scrollTo Not implemented`，不是浏览器报错。
- `npm run typecheck`：应用及speech配置均通过。
- `npm run build`：通过，使用当前源码生成最终dist。
- `git diff --check`：通过。
- 44条既有实际音频PCM摘要与V0337完全相同；冷/热32次PCM也相同。新语法明确的record读音路由与旧裸拼写不同是有意改变，**不能顺带声称人耳认证**。
- 最终浏览器真实流程、稳定性与性能pass；全部日志和gzip报告在`docs/v0337-1`。本地回环测试服务已按精确命令与cwd停止，两个端口均关闭；见service-cleanup.json，不开放公网。

## 修改文件与原因

|文件|原因|
|---|---|
|src/contextual-match.ts|两个有证据语法槽及命名/分句保守拒判|
|src/definition-translation-reviews.json|2条精确来源错译隔离，原文/身份保留|
|src/speech/preferences.ts|新建/未明确preload的偏好不自动驻留；旧true保留|
|src/speech/player.ts|明确关闭时释放Worker，防旧onerror伤害新实例，缓存不删|
|src/components/LocalSpeechPreparation.tsx|用户明确允许自动准备时保留原功能|
|src/components/SpeechSettings.tsx|说明可选预热的内存成本和关闭行为|
|src/App.tsx、package.json、package-lock.json|本轮版本标识；无依赖升级/新增|
|tests/v0337-1-context.test.js、tests/fixtures/v0337-1-context.json.gz|真实语法、拒判、来源隔离/漂移回归|
|tests/speech-player.test.ts|默认不隐式warm、关闭/撤权/换引擎、迟到错误、重建与缓存保护|
|tests/speech-preparation-hook.test.tsx、v03101-preparation-ui.test.tsx、v0336-idle-model.test.tsx|正向自动准备夹具明确选择preload true，原功能断言保留|
|tests/v0320-3-function-word-final.test.jsx|仅record已确认错误快照分支，补精确来源/完整对象保护|
|scripts/audit_v0337_1_{semantics,regressions,lexicon}.mjs|旧9条全来源、全部历史语境与全词库原始/投影对照|
|scripts/check_v0337_1_{mixed,resources}.mjs|真实3帧OCR残留与单模型资源/生命周期探针|
|scripts/check_v0322_audio.mjs|补保存问题词截图及声明独立语义质量未认证，不改播放器|
|docs/CONTINUOUS-DEVELOPMENT-STATUS.md、本报告、docs/v0337-1及本轮计划|真实验收材料、冻结过程与恢复说明|

## 剩余问题与人工验收

1. 旧9条仅安全改善2条；lead金属、裸Wind命令、present礼物、run经营、learned得知、hold抓持仍有首义/词性问题；购买record唯一目标有歧义，默认也未改善。不能宣布V0337语义质量全部达标。
2. 新36样本没有语义确定匹配改进，9条默认首义仍不适合；现有来源缺乏足够精确的语境关联。保留候选，不强绑synset、不新增脆弱词头规则。
3. 原著8词浏览器流程仍可见use名词语境优先verb、close形容词语境优先verb的问题，本轮两种通用槽未覆盖这些结构，不计为修复。3条中文OCR仍会漏筛。不能保证复杂双语字幕完全无污染；未修改阈值以牺牲英文。
4. 新词/长句ONNX仍需数秒；预热只是成本前移。RSS部分回收，有界生命周期探针不代替8GB/长期压力验证。
5. [试听清单](v0337-1/AUDITION.md)待用户在人耳下确认；所有onplaying/AudioContext/start及PCM分析均不代表扬声器实际首声或自然度。
6. 待人工：macOS屏幕选择器、真实视频/后台节流、PiP系统置顶、8GB设备及长时间资源压力。没有录音、私人页面读取或系统音频捕获。

本报告与安全代码一起创建本地提交；完整SHA以本次最终回复和`git log -1 --format=%H`为准，不写自引用伪SHA。不推送、不部署、不使用付费API；不修改旧实验副本。
