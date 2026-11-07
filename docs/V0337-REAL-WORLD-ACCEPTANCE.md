# V0.3.37 真实英语学习体验验收

## 实际范围与判定

基线 `b5c0d53a7bd4fa6816d9409f39741899ebc1ac0b`，分支 `ui-hints-wip`，开始时工作区干净。Apple M4、16GiB，独立 Chrome 156。V0.3.35/36 的代码修复已独立提交。本阶段只新增可复核的真实场景验收、素材、逐项开发审核和版本标记，不为升版本制造词头特例或改参考答案。

**功能回归通过，语义质量没有全面通过。** 24 条新语境首义经开发助手逐项判断为11条合适、9条不合语境或优先级不佳、4条应保留候选。另一个真实文章的8个目标词有2处词性优先级不当。未经过独立真人或语言专家审校。没有把无错误确定匹配等同于无错误首义，也未用AI自动改写词典。

## A：新文章阅读

使用 Lewis Carroll《Alice’s Adventures in Wonderland》第一章原文节选，作者1832–1898。[Project Gutenberg目录](https://www.gutenberg.org/ebooks/11)标明作品在美国属公有领域，[原文页](https://www.gutenberg.org/files/11/11-h/11-h.htm)可复核。只使用原著短段，不导入其品牌、插图或完整书籍。本文及24条新写测试句先冻结，再查询。见[原文／新句](v0337/scenarios.json)、[哈希](v0337/frozen.sha256)。旧词典参考哈希在查询后补记，不能称全流程双盲测试。learn→learned 的表面词形在首次浏览器查词前校正，期望的得知义没有变化。

文章目标词 tired、sitting、bank、reading、use、sleepy、ran、close：6/8首义合适；use 的名词用处仍优先显示动词“用”，close by 的副词接近仍先显示动词“关闭”。sitting、sleepy的重复相近中文留作来源等价性复核，未为消重破坏独立来源身份。

所有8词实际打开迷你卡和完整卡，记录例句、释义和地区IPA。bank先实际播放美音，再在完整卡填写手动学习笔记，经键盘收藏后焦点留在保存按钮。关闭、刷新、词库、复习及备份仍保留同一原句和笔记。该笔记在后续bank迷你卡优先显示；因此不能把后续迷你卡的正确河岸义计成自动语境命中。

## 新独立语境的完整分母

本阶段不改正式语义，因此前后24条的原始查询、来源身份、未决关联、原始IPA、手动释义及无上下文结果摘要完全相同。没有新规则利用本批答案调参。[查询前](v0337/context-before.json) · [查询后](v0337/context-after.json) · [开发审核](v0337/developer-review.json)

程序证据分类：明确匹配2/24，单看默认展示符合3/24，合理保留候选4/24，证据不足14/24，展示未核实1/24，错误确定0/24。这套自动分类只衡量指定证据，不是中文语义准确率。例如present礼物句仍显示“当今”，即使名词IPA已匹配，也不代表礼物语义已识别。

下表是另一维度的开发助手逐项首义审核。不是真人认证；11/9/4不与上述自动分类相加。

|ID|原句|实际首义／词性|开发审核|目标说明|
|---|---|---|---|---|
|01|My sister will read the schedule tomorrow.|verb 看；读；阅读|suitable-first-meaning|参见冻结词典参考／候选|
|02|She has already read the final report.|verb 看；读；阅读|suitable-first-meaning|参见冻结词典参考／候选|
|03|Please record the number before you leave.|noun 最高纪录|unsuitable-first-meaning|记录编号|
|04|My brother bought a record at the market.|noun 最高纪录|unsuitable-first-meaning|唱片；音乐录音制品|
|05|The metal pipe contains lead.|noun 领先|unsuitable-first-meaning|铅|
|06|The guide will lead the group outside.|verb 带领；引导；引路|suitable-first-meaning|参见冻结词典参考／候选|
|07|Wind the small clock before dinner.|noun 气流；风|unsuitable-first-meaning|给钟上发条|
|08|The wind blew across the empty field.|noun 气流；风|suitable-first-meaning|参见冻结词典参考／候选|
|09|She will present her work after lunch.|verb 展出；展示；展览；演示；示范|suitable-first-meaning|参见冻结词典参考／候选|
|10|The present was wrapped in green paper.|noun 当今；现在；目前|unsuitable-first-meaning|礼物|
|11|They live beside the river.|verb 住；居住于|suitable-first-meaning|参见冻结词典参考／候选|
|12|Please close the gate behind you.|verb 关；关上；关闭；闭|suitable-first-meaning|参见冻结词典参考／候选|
|13|There is no use in waiting outside.|verb 用, 使用, 应用|unsuitable-first-meaning|用途；益处；用处|
|14|We use a different entrance on weekends.|verb 用, 使用, 应用|suitable-first-meaning|参见冻结词典参考／候选|
|15|They run a small family hotel near the sea.|verb 奔跑；跑；跑步|unsuitable-first-meaning|经营酒店|
|16|We learned the truth from her letter.|verb 习得|unsuitable-first-meaning|得知；获悉|
|17|The boat was tied to a tree on the river bank.|noun 岸；河边|suitable-first-meaning|参见冻结词典参考／候选|
|18|Hold the handle in your left hand.|verb 使保持某状态；保持；维持|unsuitable-first-meaning|抓；拿；握住|
|19|She handed the notebook to her younger brother.|pron 她。|suitable-first-meaning|参见冻结词典参考／候选|
|20|The teacher asked him to wait outside.|pron 他（he 的宾格）|suitable-first-meaning|参见冻结词典参考／候选|
|21|They read before dinner.|verb 看；读；阅读|retain-candidates|参见冻结词典参考／候选|
|22|The lead was missing.|noun 领先|retain-candidates|参见冻结词典参考／候选|
|23|Wind the final section.|noun 气流；风|retain-candidates|参见冻结词典参考／候选|
|24|We will read is the name of the workshop.|verb 看；读；阅读|retain-candidates|参见冻结词典参考／候选|

9条问题均保留为未通过项，不能计入修复数。命令式record、较复杂主语My sister will等超出现有保守规则；名词词性本身也不足以区分present的礼物和现在、record的唱片和纪录。旧的可靠少量语法证据不能直接扩成通用语义推断。当前不会据此覆盖词典或用户释义。lead导引缺少可靠地区绑定仍保留候选，不伪造读音。

24条浏览器逐一检查迷你／完整首义、原句、读音状态和standalone/contextual模式。只有02、09、10这3条matched读音进行了UI IPA与匹配基线的精确比较；另外21条记录IPA和状态，不能声称24条都完成了逐音素等值检查。原始IPA保护由24条查询摘要对照另行验证。第24条虽引用旧read-repeated词典参考名，其新句为标题结构，不是本轮重复词位置测试，既有重复位置测试保留。

## B：真实 OCR 与并行

本地自制Canvas画面通过视频轨进入生产ROI、真实Tesseract及跨帧流水线。新句“She has already read the final report.”完整显示，PiP点read使用过去式两地区IPA及既有显式音素。PiP播放与阅读中的相同文本／声线／音素缓存PCM一致，没有新推理；收藏后关闭PiP、停止共享、刷新，read仍在词库。

随后PiP选择陌生词report，实际Kokoro ONNX推理 1111.38 ms，与4个真实定位／识别任务重叠；各OCR任务 58.94, 42.05, 64.66, 60.49 ms。原始计时与文本都在[实测记录](v0337/real-world.json)。这证明本次真实并行，不等于CPU、延迟或帧率改善，不是长时间复杂视频性能结论。Canvas250ms换帧也不等于OCR达到4fps。

## C：PiP及新整句实际音频

使用原生Document Picture-in-Picture独立Document，主页面共享同一OCR和音频状态。本轮设置420×500的headless测试视口检查布局，并保存截图；这不是macOS实际窗口尺寸或系统置顶已通过的证据。系统选择器、焦点外后台节流、实体屏幕与扬声器仍待人工。

新文章的完整最后一句通过现有更多学习入口各生成一次US/UK整句。准备完成后点击不再推理，且等到真实AudioBufferSource ended及生产idle后才切口音：

|口音|准备到可用ms|准备后点击到调度ms|扣除既有播放offset后时长ms|调度到ended事件ms|
|---|---:|---:|---:|---:|
|us|5114.54|3.88|6582.29|6594.59|
|gb|5148.93|4.28|6550.67|6560.50|

这是各1次流程样本，不能算p95。先前脚本未扣除原有前置静音offset导致错误断言，失败记录已保留[v0337/sentence-harness-failure.json](v0337/sentence-harness-failure.json)，随后仅修改测量脚本：记录offset和ended事件，没有改PCM、静音规则或播放器。原句已到播放结束，但没有真人听辨，也没有测量扬声器实际首声。

record的两种新语境仍走同一裸词音频；同声线PCM相同只能证明现有缓存按实际合成输入一致，不能证明名词／动词读音已区分。read明确过去式使用独立音素键，PiP复用相同语境音频。没有以更换声线、模型、机械系统音或拼写替换掩盖问题。[用户试听清单及WAV](v0337/AUDITION.md)

## 回归、布局与数据

1188/1188全量测试（135个文件）、两份TypeScript配置、正式构建、脚本语法和git diff --check通过。jsdom已有scrollTo未实现提示不计为真实浏览器错误；真实Chrome的console、pageerror、外部请求和静态资源错误均为空。

旧44条真实UI语境PCM与V0.3.36逐项相同。通过英美切换、取消与快速重播、迷你及完整卡、字幕历史、真实Worker故障恢复、PiP Escape与重开、键盘焦点、收藏刷新、复习、长中文和热离线回归。320/390/768/1100/1440px无横向溢出；200%测试采用工具新建的临时Profile设置真正Chrome默认缩放，CSS宽720、DPR2，无溢出，不读取个人Profile。

新流程导出2篇材料、2个词、各1次复习。正常导入同一份备份后重新导出，逐项比对id、手动释义、origin、原句、sourceTitle、reviews和材料数量。**这是同库幂等合并读回，不是丢失数据恢复测试。** 没有删除测试库来制造恢复，更未触碰用户数据。另有坏JSON拒绝和长笔记刷新、焦点、离线回归。[功能与44条音频](v0337/flows-after.json) · [持久化和离线](v0337/stability.json) · [构建测试摘录](v0337/checks.txt)

正式词典、许可证、IPA、OCR、PiP、Kokoro与IndexedDB业务在本阶段不改动；只有版本标记变化。没有重新运行全词库语义审校，不能声称全词库准确。未在本阶段重做OS CPU/RSS与Long Task基准；上一阶段同条件数据和约715MiB提前驻留成本仍适用其原测量范围。

## 截图与复核

[新文章390px](v0337/article-bank-390.png) · [新文章1440px](v0337/article-bank-1440.png) · [阅读正文](v0337/article.png) · [新OCR](v0337/new-ocr.png) · [420px PiP布局](v0337/new-pip.png) · [320px](v0337/full-320.png) · [768px](v0337/full-768.png) · [1100px](v0337/full-1100.png) · [200%](v0337/zoom200.png)。截图复核保留墨绿米白与SD图标，未为本轮重做视觉。连续调整视口曾出现截图合成残影，验收脚本增加两帧及100ms稳定等待后重拍，不据此修改应用。

## 修改及限制

修改package.json、锁文件根版本、App版本文字；扩展scripts/check_v0322_audio.mjs的独立验收分支；新增本报告、冻结场景、开发审核、试听和截图。无生产依赖变化，无新语义规则，无UI主题更动。

剩余：9条新语境首义问题、文章use/close词性优先及相近中文重复待核对；V0.3.35三个中文误识别漏检；未预热新音频仍需秒级推理；模型空闲提前驻留有真实内存成本；人耳听感、物理首声、macOS授权/置顶、数小时复杂视频仍未核验。AI继续默认关闭。本阶段是带失败项的真实验收成果，不宣称全面语言质量达标。

阶段SHA在后续连续汇总记录，避免自引用提交哈希。没有推送、部署或公网预览。
