# V0.3.39 真实词卡验收与候选可达性

基线 `cb233dee8dc36791f63192f4defba3aa86828482`，ui-hints-wip，阶段开始工作区干净。交付安全局部UI修复及真实验收；**不宣称中文语义质量全面通过**。原36三条改善来自V0338，本阶段没有继续按独立样本调规则、没有新添正式译义。

## 真实缺陷与最小修复

旧compact MiniWordCard每个词性只留少量摘要；原生PiP设allowReturn=false，没有完整卡入口。实际自制字幕 `She found lead in the old paint.` 显示“领先”，数据里有合法“铅”，但窗口内无法找到。先3条真实词条测试失败，再加默认折叠“其他词典候选”，每批6条，用户可继续查看或收起；只用现有core/common/special，不含review隔离内容，专门义保留限定标记。不增加选用、不替代用户笔记、不修改语义身份或来源关联。

相同词头/POS/中文/限定的文字行按已有displayRows原则去重，仅是UI投影；来源与独立sense保存在共享模型，不能推导为语义等价。不同POS和限定不混合。新增测试曾误用不存在的read夹具路径，已改为真实冻结read-perfect夹具；不是放松旧测试。候选换词默认关闭，分页有界、完整卡入口保持，manual优先不变。

截图复核又发现分页后焦点按钮会移到可视区外；新增先红后绿的第5测试。useLayoutEffect只在按钮本身仍聚焦时，按其ownerDocument与最近mini-meaning-body调整内部scrollTop，不调用窗口滚动、强制聚焦或smooth scroll。实际浏览器断言paginationFocusVisible=true、body高度422px不变、Escape返回原字幕词；无语音组件重建或生命周期改动。

生产修改限MiniWordCard.tsx、word-card.css新增4条局部规则、App/package/lock版本号。沿用16px常规中文、原主题、品牌及图标；无新依赖/全站重设计。

## 新文章与独立样本

新文章为[Arthur Conan Doyle原著开头](https://www.gutenberg.org/files/1661/1661-h/1661-h.htm)的一段公共领域作者文本，仅作隔离QA，非产品默认材料或新词典。此前未用于本轮规则设计；此轮没有再修改语义规则。它是探索性真实体验审核，**不是预先标注金标的独立准确率**。

8个实际点词：she、heard、him、love、cold、mind、reasoning、position。开发助手审核：2首义相容（she/him），5不适合（heard形容词、love动词、cold物理温度、mind动词、position观点），1词性/语法待审（reasoning与observing并列修饰machine）。前后实际输出相同，不能声称本阶段提高了真实文章首义准确率。参考中文仅从已有合法候选摘取；position没有确认合适短译，不新造词义。完整原句、原英文定义、源ID及候选见[证据](v0339/article-evidence.json.gz)与[逐项开发审核](v0339/DEVELOPER-EXPERIENCE-REVIEW.json)。

另将冻结76中15条难点在真实mini/full中逐项打开并截图：I002/016/024/034/039/045/052/055/061/062/065/070/071/074/075，完整卡首义/core/IPA/范围提示前后相同。不是15条语义通过；单独列在[人工复核清单](v0339/HUMAN-REVIEW.md)。76总集仍为0确定正确/11合理候选/0错误确定/64不足/1参考范围待核对，首义27适合/37不适合/12未决。不能把0错误确定当作0错误展示。

主要缺口仍是复杂名词短语、时间插入结构、同POS多义和短语证据关联。禁止通过给新句写答案或放低门槛来伪装改善。

## 实际浏览器与数据

临时独立Chrome156.0.8078.48，所有非项目origin请求被拦截，实际external/pageerror/consoleErrors/resourceErrors为空；没有个人Profile、桌面权限或云服务。主页面320/390/768/1100/1440、真正新建临时Profile的200%缩放（DPR2）无横向溢出；原生PiP另测320/390/420，DOM各1卡且无横溢，候选/收藏/语音可操作。

首次连续改PiP尺寸后马上截图出现重复合成，DOM并无多卡。保留[拒收帧](v0339/rejected-captures/after-pip-candidates-320.png)；等待2个rAF与250ms合成稳定后，[320](v0339/screenshots/after-pip-candidates-320.png)、[390](v0339/screenshots/after-pip-candidates-390.png)实际截图为单卡。仅修测试采图等待，未改PiP底层，不以此证明macOS系统置顶。

实际Canvas→授权测试流→ROI→Tesseract→字幕→原生Document PiP→点词→展开铅候选→双口音→收藏→Escape→关闭→停止轨道均通过。实际OCR识别日志、ended轨道和双口音请求保存在[前](v0339/experience-before.json.gz)/[后](v0339/experience-after.json.gz)。截图：[改前PiP](v0339/screenshots/before-pip-collapsed.png)、[改后候选](v0339/screenshots/after-pip-metal-visible.png)、[原著阅读](v0339/screenshots/after-article.png)、[mind真实失败](v0339/screenshots/after-article-mind.png)、[200%](v0339/screenshots/zoom200.png)。

新库恢复为第二个全新临时BrowserContext：先确认无测试收藏，导入第一个context导出的备份；刷新后2词/2阅读材料、manual含义、句子/sourceTitle、reviews=1、status、dueAt逐字段相同。没有清任何数据库。原来的同库合并、非法JSON拒绝、长手动笔记、复习、刷新、热离线也通过。[稳定性](v0339/stability.json)。热离线指已加载页面/资料的缓存查词；没有宣称所有资源从未缓存时可离线首次打开。

## IPA、Kokoro与测量

语义模块和冻结gold SHA全部未动；V0338已实际执行的10890raw、500/517/645中立对照0变化，本阶段通过相同源文件/数据hash继承该不变量，未把它冒充本阶段重新全扫10890。原始词典、IPA、来源身份、未决关联、OCR/PiP生命周期、用户库schema、Kokoro/ONNX与声线文件相对任务起点无修改。

最终44条语境真实音频逐条PCM相同，[对照](v0339/pcm-comparison.json)。US af_heart、UK bf_emma不变；刷新缓存复播无推理、不同读音不串用、快速切换/取消与真实OCR并发回归通过。[浏览器](v0339/browser.json.gz)。新增mind/lead各双口音4段真实24kHz PCM/WAV可试听，**lead这条新字幕未绑定金属读音，仍为独立词试听，不保证播放/led/**。源码传参和PCM相同不代表人耳已认证。

新增验收脚本曾错等主文档PiP按钮、又读取了点击后busy标签，均有失败日志；修为按钮所属文档、准备前稳定标签，未改生产语音。PiP计时现在在实际child点击事件中写主realm单调时钟，区分准备首次点击和就绪后播放点击，不再把手工派发时刻或上一个点击误当首声。所有数值仍是Web Audio调度，**没有物理扬声器回环或人耳认证**。

## 资源与未通过项

保留用户主动选择预热：无授权/已授权未选择时无Worker或自动声音；显式预热仅1个语音Worker。最终资源探测24次真实双声线：已加载的新词句n8调度p50 1362.39/p95 2072.50ms；内存缓存n8 p50 .62/p95 .84ms；关闭预热后缓存n2 p95 1.24ms，不新建Worker。OCR+PiP新句n2 p95 2356.93ms，实际OCR与推理区间重叠。均为小样本调度，不是自然度或设备首声成绩，不宣称本阶段TTS提速。

本浏览器进程RSS总和（不是独占内存）：授权未准备1201.1MiB→预热1973.2MiB，提前约772.1MiB；关闭且Worker实际close后1609.0MiB，并未归零。对应主页面GC堆4.51→5.82→6.55MiB，不含Worker/WASM。预热阶段累计存活进程CPU约增3.11s；后续含OCR、音频及多个阶段，不能混作一次准备CPU。真实系统聚合交换已用约0.69GiB，无法归因到本App；未测8GB设备或证明内存泄漏。原始时序在[资源报告](v0339/resources.json)。

**保留原断言的额外资源探测曾失败**：after初测及未改V0338基线的第二轮关闭，在terminate已调用、无新Worker时，2500ms仍未收到Chrome Worker close。基线再观察约505ms才close，RSS随后进一步下降。[初测失败](v0339/resources-initial-failure.json)、[基线失败及追加观察](v0339/resources-baseline-failure.json)。当前构建重跑该原断言通过，不代表间歇性关闭延迟已修好；本轮未改引擎，未删除或放宽断言，额外诊断只保存失败后的有限观察。

3条原始混合OCR样本真实本地复测：英文3/3保持，无误删；中文误读仍3/3各残留1行，qualityPass=false。[完整原始文本/ROI/来源图像哈希](v0339/mixed-ocr.json)。未扩大过滤阈值冒险删英文，也没有把执行通过说成OCR质量通过。

## 工程及性能

最终1270/1270、140文件；5条候选/焦点专项含真实先红后绿。双配置TypeScript、正式build和diff检查通过。最终dist与实际浏览器after-dist逐文件相同。jsdom scrollTo提示为已知测试环境诊断，真实浏览器无对应异常。代码审查使用React组件稳定性、effect依赖及无障碍检查：展开只影响自身有限DOM，模型hook/key不变，ownerDocument焦点正确，不引入全局滚动/transition/依赖。

同环境最终串行对照：语境冷n10 p50 75.22→74.10ms，p95 82.17→83.63ms；热n50 p50 1.08→1.18ms，p95 3.29→3.24ms。中立冷p95 82.33→81.33ms，热p95 3.14→3.18ms。各组另120次持续查询；语境GC堆20.00→20.00MiB，中立19.82→19.82MiB，长任务0。数值在小范围波动，无整体提速结论。[完整性能](v0339/performance.json)。测量期间无OCR或TTS并行，OS缓存保留。

## 修改文件及剩余范围

生产：src/components/MiniWordCard.tsx、src/word-card.css、src/App.tsx、package.json/lock版本。测试：v0339-candidate-access.test.jsx；验收工具check_v0322_audio、check_v0337_1_resources（仅追加失败观察）、新lib/v0339-experience、audit/review脚本；本报告、场景/真实证据与持续状态。原主题、SD图标、用户手写/收藏/复习、模型/声线、数据许可证、实验副本不变，无推送/部署/公网。

语义质量仍未通过：独立76没有改善，新文章仍有5个不合适首义、1个待审；OCR3条漏检与Worker close时限波动仍保留。人耳/物理首声、macOS选择器/系统置顶/真实后台节流、8GB及长时间压力待人工。[人工复核和试听清单](v0339/HUMAN-REVIEW.md)列明实际截图与源证据。本阶段只提交可验证的候选发现与焦点修复，不把报告提交当作全面质量通过。
