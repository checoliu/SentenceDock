# V0.3.38 语义证据链与有效匹配

正式基线 `4bd02470968b8da83be03ff61c39fc85f2b878cc`，ui-hints-wip。允许提交安全局部改善，但**本阶段未达到全面语境质量验收**。旧36首义适合24→27，不适合9→6，未决3不变；独立76的前后输出完全相同，不能证明泛化改善。

## 根因与最小实现

上一阶段9条目标均已有合法中文候选。阻碍主要是：已有词形关系没有被当前语法槽使用；词性识别不覆盖完成态插入副词；EWN句法frame与中文来源缺少可核验绑定；同POS的多义尚无充分线索。不是统称中文缺失或词典源坏损。

新增contextual-frame只复用现有许可资料：当前词头或已核实的过去式/分词根、同verb、完整英文定义一致、明确PWN来源synset一致，且EWN有 `Somebody ----s that CLAUSE`。完整definition仅规范大小写/空白，不用中文相似度、来源数量、词长或猜测synset关联。所有适用frame必须有来源映射；专门义参与冲突检查，缺失或不同synset即拒绝。不会创建或合并底层来源。

句法入口限定明确谓语与有限that补语。引号、词名、标题、悬空补语、复合冲突等拒绝。唯一frame且简单系表补语才确认；learn还有有据专门义竞争，因此只优先候选得知，仍显示“当前句义尚未确定”。开发案例hear的单一映射可确认，不能外推为通用语言理解。证据对象携带lexicalSenseIds、sourceSynset及sourceIdentities。

已有past/participle关系结合保守宾语槽，增加verb优先级；有限旧verb绑定可以使用已核实past根，仍需通过原来的语境frame。**不借用原形IPA**。新增POS判定最初把held已有US `/hɛld/`挤成仅未分地区 `/ˈhɛld/`，已用真实组件失败测试复现并修复：纯POS不能以额外regionless资料掩盖可靠地区citation。原始IPA一字未改。

## 真正改善及仍未解决

|ID|原句关键结构|之前|之后|证据/边界|
|---|---|---|---|---|
|H04 learn|Only after…did Mara learn that…the fair had moved…|习得|得知|真实00598954-v中文与对应英文frame；复杂/竞争义仍非确定|
|H07 led|The apprentice, who…led us past…into…|发光二极管 n.|带领；引导；引路 v.|已核实lead过去式+人称宾语/方向槽，01999798-v；未假称唯一语义|
|H22 closed|…porter had already closed both shutters.|关着的 adj.|关；关上；关闭；闭 v.|核实的分词+完成态；保留当前closed独立IPA|
|H06 held|He held the glass…|保持某状态|相同首义|仅verb/当前词形证据改善，未解决抓持排序|
|旧24:16 learned|We learned the truth from her letter.|习得|相同首义|POS/读音元数据变化，不算新闻义修复|

其余H02经营run、H09金属lead、H12纸面record、H15礼物present、H20发条wind仍未解决。完整原句、实际来源、所有候选与变化见[历史及旧36逐项对照](v0338/regressions.json.gz)；9条来源证据沿用[v0337-2审计](v0337-2/NINE-SOURCE-AUDIT.json)。不对完整句硬编码翻译。

## 验证集与审核身份

开发集38条真实/边界单测加1条IPA组件回归。先5条失败，再最小修复。独立只读代码复核增加22个反例，引用、残句、命名、专门义冲突和加载顺序经过红→绿；[复核材料](v0338/source-review.json)。加载顺序测试不能任意倒转来源原始义序：保留来源order，改词条/英文sense加载顺序；发现并固定了证据ID排序不稳定，不改展示排序。

历史262条（261唯一）+旧36全部raw/details/来源身份/成员集合/未决关联/原始IPA/手写保护通过；原有确定匹配与读音不得降级。旧36的五类仍为0正确确定、7合理候选、0错误确定、29不足。首义改善是另外维度，不能把弃答算作正确匹配。

独立构样76条、18个词族；构样助手在改规则前冻结，曾接触旧输出片段；主实现冻结代码后才解封，SHA与[code-freeze](v0338/code-freeze.sha256)及[gold](v0338/independent-60.sha256)可核对。规则没有按新76调整。独立评分助手因工具额度停止，没有完成独立评分文件；主实现接手逐项开发审核，**不是独立真人语言专家认证**。

|独立76维度|之前|之后|
|---|---:|---:|
|正确确定匹配|0|0|
|合理保留候选|11|11|
|错误确定匹配|0|0|
|证据不足|64|64|
|无法核实（参考评价范围）|1|1|
|首义适合|27|27|
|首义不适合|37|37|
|首义不确定/待核对|12|12|
|首组POS与唯一参考一致|50/68|50/68|

8条参考词性本来不唯一，不进68分母。未确认不是错误确定，但37条不适合首义仍是实际质量问题，不能以0错误确定粉饰。97个参考证据锚中73个准确sourceIdentity可读回、24个仅有英文定义；这是证据覆盖，不是97条语义准确。英文参考无中文不代表整个词库没有中文。I071金属罐英文身份正确，但“听头；马口铁器”中文自然度待审；I074把need not的否定义作为need单词目标，原始modal定义为have to，评价范围待核实，冻结参考未改、未记为通过。官方[Cambridge语法](https://dictionary.cambridge.org/grammar/british-grammar/have-to-and-must)将need not作为无义务结构；这里只作小规模语法核对，没有导入商业正文。

完整逐项记录见[开发审核](v0338/DEVELOPER-REVIEW.md)、[JSON](v0338/DEVELOPER-REVIEW.json)和[实际前后输出](v0338/frozen-results.json.gz)。这是有局部收益但泛化未证实的结果。

## 数据、浏览器与发音

无上下文10,890 raw、500固定、517历史、645投影全部一致；source/link/review/member/IPA/manual变化0，[对照](v0338/neutral-comparison.json)。未改词库原数据、许可证、学习schema、IndexedDB、OCR/PiP生命周期、Kokoro/ONNX/声线/缓存或预热策略；无依赖变化。

真实独立临时Chrome只访问项目回环origin，全部外部请求阻断。9条mini/full一致，五宽度320/390/768/1100/1440、200%缩放无横向溢出；完整卡仍可发现合法候选。实际OCR→字幕→原生Document PiP、焦点/Escape、收藏刷新、复习、JSON非法文件拒绝与同库幂等合并、热离线通过。备份尚不等于缺数据新库恢复，下一阶段补充。截图：[learn改后](v0338/screenshots/H04-full.png)、[led改后](v0338/screenshots/H07-full.png)、[closed](v0338/screenshots/H22-full.png)、[320](v0338/screenshots/lead-320.png)、[390](v0338/screenshots/lead-390.png)、[1440](v0338/screenshots/lead-1440.png)、[200%](v0338/screenshots/zoom200.png)。修改前见v0337-2同ID截图。

44条既有UI语境音频PCM逐条一致，美音af_heart、英音bf_emma未变；缓存复播/刷新后同读音不推理、异读不串用。完整句双口音到自然ended、真实OCR与新词推理重叠通过。[PCM](v0338/pcm-comparison.json)、[浏览器](v0338/browser.json.gz)、[真实流程](v0338/real-flows.json.gz)、[持久化](v0338/stability.json)。未测物理首声，未认证自然度/真人听辨、macOS选择器/置顶、8GB设备或数小时稳定性。

## 工程及性能

最终重跑1265/1265，139文件；双配置TypeScript、正式构建、git diff --check通过。当前dist与浏览器使用的after-dist逐文件相同。日志保存在v0338/*-delivery.log；jsdom的Window.scrollTo未实现提示不作为真实浏览器错误。

同机器、同Chrome、串行且不并行OCR/TTS，10次冷查询/50次热查询：语境冷p50 75.63→66.34ms，p95 91.80→79.63ms；热p50 1.13→1.09ms，p95 3.40→3.17ms。中立冷p95 82.34→86.02ms，热p95 3.17→3.43ms；两方向都有波动，不能宣称整体提速。GC主页面JS堆语境19.93→20.00MiB，中立19.81→19.82MiB，长任务0。每组另120次连续查询记录见[完整性能](v0338/performance.json)。OS文件缓存保留，主页面堆不含Worker/WASM/整个浏览器RSS。本阶段不重测物理扬声器起点，也不把普通浏览器调度当作声学时延。

## 文件与剩余范围

生产文件：contextual-frame.ts新模块；contextual-match.ts局部句法/证据入口；word-presentation.ts只透传证据；App/package/lock仅版本号。新增两套专项测试/真实夹具、冻结/历史对照及开发审核脚本、本报告和证据。未整体合并实验副本。

下一阶段不按独立新76调参；修复真实PiP摘要截断后候选不可达的问题，做新文章/新字幕/新库备份恢复及人工复核材料。整体语义目标仍未全面通过，保留未决项目。
