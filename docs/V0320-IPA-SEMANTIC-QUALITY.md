# V0.3.20 英美IPA证据与中文语义精度

日期：2026-11-05。已完成本轮有证据的定向修复和工程验收，**不等于全词库语言专家审校通过**。不推送、不部署、不请求模型、不引入商业词库。

## 1. Git基线与保护范围

基线 `f42326a94bc69b4db9638d24c79f280b2923f750`，分支 `ui-hints-wip`，开始时工作区干净。已读取AGENTS及V0.3.19报告，先冻结查询结果再改运行时。只读提取本次精确Git源码形成独立基线构建，没有使用实验副本或旧版本快照代替比较基线。

原始public词典/IPA/索引、个人数据库、收藏、复习、笔记、OCR/PiP生命周期、Kokoro/ONNX、SD图标和主题均未修改。没有新增/升级生产依赖。包和App只有本轮版本标记。

## 2. 地区来源与转写边界

来源链：精确点击词 → spelling/word-details → lexical direct与独立地区分片 → sourceIPAVariants格式解析 → declaredAccents原始地区证据 → 同词头候选（不借原形IPA）→ accentIPA过滤已知冲突 → 词卡按已知词性选择，未知时保留候选。

| 数据 | 地区证据 | 约束 |
|---|---|---|
| Simple Wiktionary | UK/US等原标签 | 无标签保持unknown；旧POS关联不当然可信 |
| EWN | 原GB/US variety | 不是从另一口音转换；发现部分旧记录词性错配 |
| English/中文Wiktionary | RP/GA/UK/US/地区标签、显式中文复合地区标签 | 分清通用、地区、方言；保留实际sourceRecord/reading |
| CMUdict | 原ARPAbet + 已有美式宽式转换 | 仅US；没有产生UK数据，原转换器不变 |

没有发现US→UK音素机械替换、无条件删除r或用原形音标填变形词的实现。本轮也没有新增这些行为。不同转写（r/ɹ、音节点、宽/严式、现代南英与传统RP等）不自动视为错误。

参考 [Oxford发音说明](https://www.oxfordlearnersdictionaries.com/about/english/pronunciation_english) 核对重音、弱读、可选linking r与转写惯例。Cambridge说明及代表词直接请求403，未绕过；其搜索索引能核对分类及use的s/z差异。没有把商业正文/音频带入应用，实际修复依据是已有许可源。详情见 [来源与许可](v0320/SOURCES.md)。

## 3. 修复前真实审计

10,888为V0.3.18已有固定查询token表（保留大小写、词形及缺失项），不是10,888个全部独立词元或全部语义正确的词。

| 指标 | 修改前 | 修改后 |
|---|---:|---:|
| 有可查询US地区候选 | 10635/10888 (97.68%) | 10635/10888 (97.68%) |
| 有可查询UK地区候选 | 5918/10888 (54.35%) | 5942/10888 (54.57%) |
| 仅有未标地区IPA | 33 | 33 |
| 不同IPA字符串候选的查询 | 5735 | 5752 |

地区候选覆盖指有效格式、明确来源地区且不在已知冲突池；**不是人耳、专家或全部词性读音正确率**。多字符串数量包含记号差异，不能称为已确认同形异音数或错误数。

已标US/UK的旧候选与当前地区证据规则矛盾的查询0（[地区审计](v0320/region-source-audit.json)）；这不代表所有音标都正确。开发来源核对确认4词9个读音/POS错配记录；另外原数据自带POS-uncertain标记，不能一概计为错音。回溯记录池中41个查询含C类标记，专项198中9词含这种冲突记录，均不等于41/9个词全部读错。

## 4. 确认缺陷与最小修复

### 地区字段遗漏

原始中文复合标签如`en，標準英音，通用美式`，旧逻辑只认独立英文token，因此明确来源仍留在unknown。本轮只解析**完整白名单地区列表**，不按子串猜测；`非標準英式`、`not UK`、`US-like`、混入名词说明的列表不能用作地区断言。不能把语言代码en当英国证据。

恢复的音素与原记录完全相同，来源记录不变。live的动词`/lɪv/`由实际中文来源明确同时标标准英音/通用美式，现能在两栏正确显示；不是把美音复制给英音。

本轮1991条地区候选扩充涉及831个查询（含大小写等变体），不等于1991个新词或831个独立新词头。新增UK覆盖的24个查询：ambiguous、apples、baxter、bin、blankets、blood、brazilian、debra、denise、drink、even、facebook、had、karma、lighten、mini、myself、needle、orleans、pie、same、shift、uncle、zoe。例如ambiguous原已带`英國`和`/æmˈbɪɡ.ju.əs/`，只是未正确进入UK；apples使用自身`/ˈæp.əlz/`，不借apple音标。

### 词性错配

旧打包EWN object/conduct包含同一拼写下相互冲突的名/动词读音；旧构建按词条复制Lemma pronunciation，没有在展示候选层筛查此类关联。Simple的close形容词有带z的动词读音；中文来源use动词有带s的名词读音。未重新下载/重写原始dump，也不把全部来源的其余记录判错。

| 词 | POS | 地区 | 来源 | 旧候选 | 新处理 |
|---|---|---|---|---|---|
| object | verb | gb | ewn | /ˈɒb.d͡ʒɛkt/ | 退出默认池，原文留待核对 |
| object | verb | us | ewn | /ˈɑb.d͡ʒɛkt/ | 退出默认池，原文留待核对 |
| object | noun | unknown | ewn | /əbˈd͡ʒɛkt/ | 退出默认池，原文留待核对 |
| conduct | verb | gb | ewn | /ˈkɒndʌkt/ | 退出默认池，原文留待核对 |
| conduct | verb | us | ewn | /ˈkɑndʌkt/ | 退出默认池，原文留待核对 |
| conduct | noun | unknown | ewn | /kənˈdʌkt/ | 退出默认池，原文留待核对 |
| close | adj | gb | simple | /kləʊz/ | 退出默认池，原文留待核对 |
| close | adj | us | simple | /kloʊz/ | 退出默认池，原文留待核对 |
| use | verb | unknown | zh-wikt | /juːs/ | 退出默认池，原文留待核对 |

正向证据来自已有Wiktionary/Simple/EWN对照，例如object动词`/əbˈd͡ʒɛkt/`、close形容词`/kləʊs/`和动词`/ˈkləʊz/`。conduct动词可靠通用`/kənˈdʌkt/`仍未有足够UK标签时，不再拿名词重音填UK空缺；保留通用证据并显示缺对应词性音标。

原9记录仍在dictionaryPronunciations及“待核对的来源音标”内，不删除资料。既有POS-uncertain同样不作为确定默认候选。共52条地区候选/20查询退出默认池，其中包含这些原有冲突标记，不将52条全算成本轮新证实错误。

### 选择与证据状态

A：明确地区及词性来源（不是语言专家认证）。B：地区或词性尚未明确的可靠记录，CMU的未标POS美式也保守归B。C：确认冲突或来源明确标词性待核对。D：缺少有效音标。分级是兼容的派生函数，不改DB/原始数据结构。

已知POS没有匹配项时，未知POS若存在多个不同IPA不再取首条冒充对应读音，显示“多种读音，展开查看”。单一合法未标POS候选仍兼容保留。未标地区的异读详情增加实际POS、源名、reading；lead的guide读音可看见其真实意义，但不假标UK。

## 5. 同形异音15词结果

以下是开发助手结合源定义/标签的摘要，不是独立语言专家结论；完整POS、UK/US、原始条件与实际显示在 [198词明细](v0320/sample-audit.jsonl.gz) 和 [浏览器读音记录](v0320/readings-browser.json)。

| 词 | 结果/限制 |
|---|---|
| record | noun首重音与verb后重音保留，UK `/ˈɹɛk.ɔːd/`、`/ɹɪˈkɔːd/`分别归POS；不永久绑定一个 |
| lead | 金属`/lɛd/`与guide`/ˈliːd/`均保留；guide泛地区记录不变成已确认UK；词性本身不足以区分两种动词 |
| read | UK现在`/ɹiːd/`、过去`/ɹɛd/`及原条件保留；不猜句中时态 |
| live | 动词UK/US `/lɪv/`显式恢复，形/副`/laɪv/`保留 |
| wind | 空气义和缠绕义保留；源标British Southern Standard的`/wɑjnd/`不因不同惯例盲改 |
| object | 名词与动词重音分开，错误EWN关联不作默认，原记录待核对 |
| present | 名/形首重音与动词后重音保留；另带past的源记录仍需核实条件，不当成普通present过去式自动使用 |
| produce | noun首重音与verb后重音、dju/d͡ʒu等来源变体保留；未定POS中文记录不借作确定动词 |
| conduct | 名词UK来源保留；动词未知地区的可靠读音保留，不用名词IPA回填 |
| minute | 时间名词和微小形容词保留；形容词多种RP元音变体不当成错误；上下文不足时不强选 |
| close | 形容词s/动词z区分，2条错配退出默认；其他条件和来源仍保留 |
| use | 名词s与动词z分开，中文来源的未标地区动词s记录待核对 |
| tear | 眼泪与撕裂的不同读音/意义保留，词性不足时不强定 |
| bow | 弓/拉弦与鞠躬等读音保留，泛地区不推UK |
| bass | 音乐与鱼的泛地区候选保留，缺明确UK时保持缺失 |

/ɒ/、/ɑː/、/ɔː/、/əʊ/、/oʊ/、/ɜː/、/ə/、/ʊ/、/uː/、/ɪ/、/iː/及长音、主次重音、点和(r)均有不改写回归。没有按字符把US变UK，也没有删除r来制造非卷舌。

## 6. 中文精准化与范围审核

| 目标 | 原显示问题 | 有据处理 |
|---|---|---|
| American美国关系adj | “美的；美国的”含容易误读为美丽的简称组合 | 对2个精确源元组改用现有同义合法译词“美国的”，英义仍是美国/人民/语言/文化关系义 |
| journey一般名/动词 | 同义组中仅“旅游”易将一般出行缩为休闲活动 | 对2个源元组使用同组现有译词“旅行”；其余旅行/旅途/旅程表达和原始旅游证据保留 |
| American历史adj | 英文British North America，中文美国的缩窄范围 | 精确1记录进入review；原文保留，无合法替代不生成新中文 |

4条是展示具体化，不夸大为4条全新绝对错译。历史范围1条明确需要复核，不假装已有正确替代。

run、learn、make、hold、preserve、lead、bank、record、of、the、call、journey、English、American共14词做源义/词性核心抽查。English核心5项及美国人/美国英语区分保持；make没有退化为“制”；learn/ run独立概念保留；hold抓持/fruit preserve已有有限语境规则不变；call不恢复HTML实体。bank河岸/金融义并列保留，未无证据改默认词频排序。

全词库WSD未实现：词性不一定足以判定义项或异读，lead/read/tear等仍保留候选，已有保守语境逻辑不被AI替换。of的中立旧顺序、run/call/journey的近义密度等未凭猜测全局重排或按中文同字合并。本轮也不声称所有核心义已经完整自然。

## 7. 样本与审核真实分母

专项样本在实现前冻结为198个唯一查询词；分层可重叠。

| 选样层 | 数量 |
|---|---:|
| high-frequency | 100 |
| multi-pos | 50 |
| heteronym | 30 |
| accent-difference | 30 |
| chinese-polysemy | 34 |
| historical | 21 |

50个“多词性”选样候选中只有47个可由当前中文来源证实多个非未知/非专名POS；learn/bass/get在该口径未证实，不虚报50。15词做选定读音/条件源核对、14词做选定核心中文源核对，合并27词；其余171词仅程序检查。独立真人/语言专家审核0；所有198词都不能因此宣称专家认证。

专项地区候选：UK 172/198→173/198，US 192/198→192/198。165词有多个不同IPA字符串，包含转写差异，非165个错音。9个专项词含待审POS/来源冲突标记，非全部义项错误。表中每条记录保留POS、UK/US、源URL/许可、原英义、原中文、显示层、问题及审核状态；英义缺失则null，不补造。

[样本](v0320/sample-words.json)、[审核摘要](v0320/sample-quality-summary.json)、[逐词完整明细](v0320/sample-audit.jsonl.gz)。没有AI翻译、模型自评分或伪造正确率。

## 8. 10888与500词强制回归

10,888逐查询检查：raw dictionary结果、raw WordDetails（包括原IPA）、SourceRecord身份、semanticAssociations（含unresolved）及手动字符串哈希全部相同。public原始资料0修改，不清库、不迁移。

500冻结词默认首义变化0；核心展示结构仅American与journey两词的上述文字具体化。另American一条历史义由special移至review。未引入sourceDisplayTotal或全局重排序，不删除独立义项，不把展示变化反写到原始语义身份。

共848查询的候选或附属信息/核心文字变化逐条记录，其中地区扩充831查询，退出默认池20查询，集合有重叠；不能简单相加当独立词数。新增1991条均匹配旧unknown原记录和明确标签，原/新音素字符串相同。移出52条均匹配精确审核或原POS-uncertain。**非预期候选变化0，音素改写0。**

[完整前后查询](v0320/before-all.jsonl.gz)、[最终查询](v0320/after-all.jsonl.gz)、[完整变化](v0320/changes.json.gz)、[逐IPA动作台账](v0320/ipa-change-ledger.jsonl.gz)、[规则验证](v0320/change-verification.json)。台账newIPA为null表示“退出默认候选”，不是删除源IPA；地区恢复的old/new IPA相同，仅unknown→明确地区。

A/B/C/D记录池数字只描述候选与未标地区池，不是所有源事实的错误率；C被隔离后源记录仍存在，不能以池中C减少宣称源错误已清零。

## 9. 查询性能与资源

精确基线和最终完整构建分别服务本机4188/4186，同一隔离headless Chrome 156.0.8078.48、arm64、HTTP头、静态资产。设备M4/16GB按用户提供，本轮同机实测；硬件品牌sysctl二次读取被沙箱限制，没有伪造硬件核验。审计/测试结束后逐次测量，无模型运行。

| ms | 基线 | 最终 |
|---|---:|---:|
| 冷p50（10新上下文，禁HTTP缓存） | 53.06 | 51.39 |
| 冷p95 | 76.28 | 74.32 |
| 热p50（50样本） | 0.92 | 0.93 |
| 热p95 | 2.67 | 2.54 |
| 观察到查询长任务 | 0 | 0 |

20词后诊断GC存活JS堆 19.38→19.40MiB。不是OS总内存/RSS。样本有限且有自然波动，不将几毫秒差异宣称显著提速。既有LRU不变，新静态审核表有固定大小，没有新无界缓存。

懒加载dictionary chunk约195.92kB/gzip34.27kB；原始public资源体积不变。审计数据和gzip快照只在docs，不塞入主JS。真实原始计时：[性能](v0320/performance.json)、[JS堆](v0320/memory.json)。未重测Kokoro推理、物理首声或长期CPU，本轮不是TTS性能改版。

## 10. 隔离浏览器与截图

只用工具创建的临时headless Chrome/Context和独立200%测试Profile，访问本项目本地URL/自制Canvas；未接管私人Chrome/ChatGPT、未全局键鼠、未读取个人DB。模型和外网请求0。商业指南检索使用单独文档工具，不在验收Chrome打开个人或外部页面。

- 320/390/768/1100/1440：迷你/完整词卡、record/live/English，16px/400正文，Tab/Shift+Tab/Escape，无横向溢出。
- 实际200%缩放：临时Profile，DPR2/有效宽720，词卡/固定收藏/滚动无横向溢出。
- 15异读词+American/journey：源详情、POS/条件、unknown与C保留，desktop实际查词；额外320/390验证live/object/conduct的长状态文字，无溢出。
- 收藏刷新、繁体手动笔记原样、English特殊义折叠与全部源详情、hold/preserve原句关联通过。
- 自制Canvas真实Tesseract→原生PiP；live两口音实际都显示`/lɪv/`，查词/收藏/冻结恢复/快切/Escape/3次开关/停止轨道/Worker替换/父页关闭/API缺失降级通过。OCR/PiP仅兼容回归。
- 新PiP脚本首轮把live预期写成“生活”，实际源义是“住；居住于”；按正确源义修正该新增脚本后通过，旧断言没有降低。初次失败截图保留，不冒充产品缺陷修复。

[五视口](v0320/after-browser.json)、[相同材料前后](v0320/comparison-browser.json)、[异读详情](v0320/readings-browser.json)、[收藏编辑](v0320/flow-browser.json)、[原句刷新](v0320/saved-browser.json)、[OCR/PiP](v0320/browser-regression.json)。全部pass，页面错误0。

截图：

- live：[前390](screenshots/v0320/before-comparison/live-390.png) / [后390](screenshots/v0320/after-comparison/live-390.png)，[前1440](screenshots/v0320/before-comparison/live-1440.png) / [后1440](screenshots/v0320/after-comparison/live-1440.png)。
- American：[前1440](screenshots/v0320/before-comparison/American-1440.png) / [后1440](screenshots/v0320/after-comparison/American-1440.png)。
- [object源详情320](screenshots/v0320/readings/object-320.png)、[conduct长状态320](screenshots/v0320/readings/conduct-320.png)、[record详情1440](screenshots/v0320/readings/record-1440.png)、[200%](screenshots/v0320/after/full-zoom200.png)、[PiP live](screenshots/v0320/regression/context-live.png)。

IPA文字正确性与TTS音频分开：Kokoro代码、声线、缓存、取消和所有权未变；**未做人耳听感/同形异音实际出声确认**，不能用截图证明模型会读出所选词典IPA。系统窗口置顶观感、真实视频网站和系统共享选择器仍待人工验证。

## 11. 自动测试

- `npm test`：120文件，926/926通过，0失败；原898保留，新增28项。
- 新增覆盖：复合标签与否定/注释拒绝、真实错配、同形异音源保留、A/B/C/D、12组音素/重音/r不改写、UI冲突详情和多候选回退、泛地区词性/定义、American/journey精确源、历史范围隔离。
- 四项真实IPA问题、两项中文具体化、泛地区详情和历史隔离保留失败复现；另补旧记录缺tags兼容与B级原因准确性，均保留失败复现；未删旧测试或降低断言。新测试早期Node URL/JSX环境问题已修复，与产品缺陷区分。
- `npm run typecheck`：应用和speech两套通过。
- `npm run build`：正式构建通过，含本地OCR/语音资源核验；`git diff --check`通过。
- 原TTS缓存/取消/所有权、OCR/PiP、词形、IPA、来源、收藏、复习、JSON备份及本地持久化原测试保留通过。

## 12. 修改文件

运行时：`src/ipa.ts`（显式地区/证据状态）、`src/word-details.ts`（派生地区及冲突过滤）、`src/components/AccentPronunciation.tsx`（候选/冲突/泛地区源说明）；数据审核：`src/ipa-reviews.json`、`src/sense-corrections.json`追加4项、`src/meaning-reviews.json`追加1项。`src/App.tsx`及package/lock仅版本标记。没有样式、字体、品牌或引擎改动。

测试：`tests/v0320-ipa.test.js`、`tests/v0320-ui.test.jsx`、`tests/v0320-semantics.test.js`、来源夹具。审计/基线/浏览器/性能工具均为本轮`v0320`脚本。文档、台账和截图位于本报告及docs/v0320、screenshots/v0320。已有AGENTS未替换。

## 13. 剩余问题与提交

- 仍有4946个固定查询没有明确UK候选，253个无US候选；不等于这些词发音错误。专项UK缺失完整名单见审核摘要。
- conduct动词、lead的guide、部分bass/bow等缺地区证据；read/lead/tear等上下文不能唯一判断时继续候选。present带past标签的附加记录、其他原POS冲突和古旧/地区变体仍需进一步源核对，不自动充作普通读法。
- 中文只修有证据的4元组和1历史范围隔离。of默认顺序、近义密度、部分专业/历史义等仍未通过全量语言审校；171专项仅程序检查，所有198均无独立专家认证。
- 未自动启用AI，无新模型/付费服务，没有商业词库再分发。没有触碰个人学习数据或实验副本。
- 本报告对应包含它的本地V0.3.20提交，SHA见交付消息或 `git log -1 --format=%H`；提交前diff核对、提交后工作区核对。未推送、未部署。
