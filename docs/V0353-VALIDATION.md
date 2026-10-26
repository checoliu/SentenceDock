# V0.3.5.3 日常可靠性与AI止损验收

2026-10-26，基线1d93ee8ca4d9c27e3679dbb7cb6652fd20a33d9b，ui-hints-wip。目标是关闭AI后可靠学习；本轮**没有调用Qwen、调提示词、换模型或重算模型质量分数**。适配器、原76+120用法、gold、原预测及失败记录保留。

## 修改与原因

| 范围 | 文件 | 原因与结果 |
| --- | --- | --- |
| AI开关/传输 | src/ai/preferences.ts、client.ts、ai-lab.tsx、LocalAISettings.tsx | 忽略旧enabled=true；新页/刷新/bfcache一律关闭；仅实验页主动勾选后再点检测/分析才请求。底层detect/http有门禁；关闭取消并清状态，不新增ps/generate卸载请求；关开竞态不会复活旧任务。 |
| 正式词卡 | WordEditor.tsx、MiniWordCard.tsx、word-presentation.ts | 多义项明确是候选，选用后显示所选词性和中文，保存对应出处/原句，刷新可见。通用候选收藏记录全部可用出处，过长则指向完整来源工件，兼容原500字符字段。提交时取同一词典快照，避免快速收藏早于autofill effect丢释义/出处；手动和已有记录优先。 |
| 合法中文 | reliable-dictionary.ts、dictionary.ts、reliable-zh-v0353.json | 仅把已有核验快照中14条贡献者原文中文接入正常查词；保留父SHA和逐条归属。许可/来源字段缺损、English-only、模板或未知来源拒绝进入；补充文件失败不影响旧词典。没有AI翻译。 |
| 音标展示 | AccentPronunciation.tsx | 不再用粗语法hint自动筛IPA；当前读音未确定时标明首条只是词典记录，只有用户选词性才按其筛选。地区未知不假标英/美；原始异读标签保留。相同POS多读音仍需人工核对，不把TTS试听当作判义。播放/声线/缓存逻辑不改。 |
| 来源入口/样式 | WordKnowledge.tsx、product.css | 保留折叠版权信息并加入新数据出处入口；选义按钮常显、可触屏/键盘操作，修复旧hover覆盖层拦截点击；320px压缩品牌文字视觉占用，保留设置和全部导航，不隐藏溢出内容。 |
| 研究/约束/回归 | V0353审计工件、scripts/V0353-audit-sources.py、AGENTS.md、相关测试与说明 | 固化AI隔离约束，逐条追溯9条缺完整义和分类196条旧样本，不删除案例或改变旧分母。 |

现有WordCard/备份version1、IndexedDB结构、词库ID和复习调度不改。沿用“每个词一张收藏卡”；在另一原句明确选用新义并保存时更新该卡的释义/来源，未选用且未勾更新来源时保留旧句。源词典不反写；旧手动笔记及繁体原文不改。

## AI隔离的实际证据

静态入口：正式App仅引入关闭广播/实验链接，不创建LocalAIClient，也不把实验语境结果交给词卡或OCR历史。NORMAL_FLOW_AI=false，提示词/模型/原研究不改。Kokoro是独立、已有授权的朗读系统，关闭Qwen不影响它。

单元测试先复现旧授权恢复、关闭仍检测/卸载、快速关开旧show/generate/轮询复活等失败，再通过真实client/UI mock网络验证门禁。关闭只取消并依赖原30秒keep_alive，不声称立即清掉已加载模型；本轮未查询Ollama实际驻留，避免关闭后新增任何API请求。

真实临时Chrome已注入旧enabled=true，在阅读、10种用法词卡、收藏、设置、复习、JSON往返、关闭/启用后立即关闭、原创OCR和窄屏操作中，**11434的全部请求尝试为0**；路由在发出前阻断并计数。Kokoro独立测试也为0。未启动Ollama、查询模型、执行预热或上传内容。

## 正式词卡回归

使用的回归文本仅为原创工程句子，不作为生产硬编码：

- A minute difference. / A minute ago.：n./adj.合法中文并列；分别明确选用后保存为`adj. 微小的`与`n. 分钟`，原句准确更新。打开另一句不选义直接保存，旧原句保持。
- advance booking / advance booking online：均显示提前/预先、预付款、推进等按词性分组的合法候选，不自动断定。没有复用研究结果。
- lead a team / lead a quiet life / lead pipe：领导、过活、铅等合法候选保留；不把任何一个标为自动确定句义。
- learned professor / She learned the truth：博学/学习及屈折信息分开；现有中文仍缺完整“得知”义，不凭AI补造，英文参考和手动填写可用。测试主动写入“得知（我的手动笔记）”，刷新/备份合并保持原样。
- read / lead：保留真实IPA与词性/时态标签，未标地区不复制为另一地区。裸词Kokoro不保证按当前词义消歧，提示明确，不声称所有同形异音发声已经正确。

词卡剩余候选可展开选用；相同中文不同时选中不同POS，所选POS一并存在原meaning字符串，无新schema。跨来源相同中文可以去重，但不得把后者英文定义嫁接给前者出处；相同来源定义才合并别名。缺翻译保留缺失状态/手动入口，空例句不造内容。

## 九条来源追溯与旧报告勘误

[逐条审计](V0353-source-audit.json)、[说明](V0353-SOURCES.md)、[196条错误分类](V0353-error-classification.json)保留候选ID、原义项、许可、路径与32项输入SHA。

9条都有已记录许可的通用内容，不等于9条非法来源；h011/h016/h026/h031/h036/h043/h053共7条在本地核验范围缺完整当前义。h025已有合法put off、h045已有cold feet表达核心，只是旧检索/锚点未关联。无完整义/无法验证的解释不作为当前句确定事实，合法通用义保留；正常流程完全不读取这些AI研究预测，整体隔离，而非删除样本刷分。

分类是可复算开发审计，不是模型自评或新准确率，多标签可重叠：完整义缺7、词形30、词性19、MWE13、上下文约束不足30、过度确定未拒答21、句译/情境扩展25（其中完整整句20）、来源/候选链不完整10、中文表达缺损/混义70。原97条未完整达标案例全部保留。

**更正上一轮文字报告**：旧w47实际是“They paid an advance before the work began.”且complete=true；booking是w49，旧196条没有booking online。此前报告把w47当成online变体错误，属于文字报告错引。本轮新审计按原JSON更正说明，未篡改旧报告/分数/样本。

## 词典与授权

14条新接入记录与public/context-lexicon/v0352.json的原文中文逐项相同，测试校验父SHA与完整source数组；只有显示层转换简体、折叠重复繁简别名。沿用Wiktionary贡献者CC BY-SA 4.0，固定版本、哈希、归属、修改说明都在新文件和DICTIONARY.md；程序许可证不改。原89份词库/音标工件原样，未抓取商业词典或引入无授权翻译。

## 隔离浏览器与数据验收

Chrome156.0.8078.48；工具新建临时无头profile和Context，仅本项目4174，所有Ollama/其他网络拦截。Kokoro只使用此前授权并已在本地的固定模型工件，由测试路由本地供给，未新增下载/模型。未连接个人Chrome、ChatGPT、桌面全局鼠标键盘或私人页面。

[浏览器记录](V0353-browser-validation.json)：10个用法、选义/词性/精确出处、已有原句保留、当前原句更新、手动优先、2词/1材料JSON导出/合并/刷新、词库搜索、复习答案初始隐藏通过。仅操作自己的临时学习数据，不清用户库。

本地capture-test真实Tesseract识别原创Canvas `We preserve the forest.`，冻结、校正为`We preserve the forest carefully.`、保存、撤销与收藏通过，原始识别文本在详情中保持不变；单个OCR Worker。该页面替换了系统共享输入，只验证本地Canvas链路，不冒称实测了系统共享授权或视频网站。

320px scrollWidth=320、390px scrollWidth=390；所有设置/导航可见，选义可点，无横向溢出。截图：

- [桌面已保存选义](screenshots/v0353/minute-choice-desktop.png)
- [320px](screenshots/v0353/card-320.png)
- [390px](screenshots/v0353/card-390.png)

## 当前音频基线

[原始记录](V0353-audio-baseline.json)。Apple M4/16GiB，独立临时Chrome、原WASM Kokoro，工程美音am_michael/正常速度与上轮一致，英音为既有默认bf_emma。仅测试profile设置，不改用户偏好或播放器实现。

| 测项 | 模型加载 | 新推理生成 | 点击到AudioBuffer调度 |
| --- | --- | --- | --- |
| 美音beautiful首次 | 621.4ms | 2224.4ms | 2917.2ms |
| 美音beautiful缓存5次 | 0 | 0次新推理 | 1.2～1.4ms |
| 美音完整句首次 | 0 | 5659.1ms | 5679.0ms |
| 完整句缓存 | 0 | 0次新推理 | 1.2ms |
| 英音beautiful首次（模型已加载） | 0 | 1503.5ms | 1524.0ms |
| 英音缓存 | 0 | 0次新推理 | 1.4ms |

完整句为“I realized that learning English could be interesting.”。无Ollama请求、页面错误或系统TTS回退。本轮不重写TTS，不用隐藏等待制造快；**没有物理回环/实际出声测量，声学p95未验证**。另有[正式词卡跨页缓存实测](V0353-card-audio.json)：实验页准备后进入正式词卡，从持久缓存解码就绪，实际点击美音喇叭到AudioBufferSource.start为1.0ms，新生成任务0、Ollama请求0；仍不是声学延迟。1.2～1.4ms只代表已缓存音频的播放器调度，不能代替听见声音延迟；首次陌生音频仍需真实推理。

## 最终工程验证与限制

npm test：383/383，61文件，原有测试保留；两套TypeScript与npm run build通过。Python词典测试13/13，来源审计--check通过（196/97/9及32项输入哈希）。未发现保留功能回归，过程中暴露的旧数据tags缺失、English候选排序、跨来源去重、快速收藏竞态、悬停点击拦截和320px导航溢出均修复并复测。

未增加依赖、迁移数据库、修改既有IPA/TTS/OCR核心、删除研究、推送或部署。仍不具备可靠自动语境消歧；7条完整义缺失、2条旧实验检索关联缺口未用生成内容填补。单词TTS同形异音不保证正确，系统共享真实权限与长期资源压力未在本轮测量，关闭时原模型实际驻留至TTL未实测。实验AI只供主动研究，不能替代正式词典或覆盖记录。
