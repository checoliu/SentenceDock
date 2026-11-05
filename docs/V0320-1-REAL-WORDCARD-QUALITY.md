# V0.3.20.1 实际词卡准确性修复

日期：2026-11-05。基线 `f69c5ea764ede0b501924782af83a20dfc01cd1a`，分支 `ui-hints-wip`，开始时工作区干净。没有恢复实验副本、重置历史或覆盖用户文件。本报告随本轮本地修复提交，最终 SHA 见交付回复与 `git log -1`。

## 1. 实际复现与根因

已冻结 `She / she / SHE / beside / Beside / besides` 的真实 DictionaryResult、WordDetails、sourceRecords、POS、语义关联、核心/补充/专门义和所有 IPA。完整目标证据在 [固定夹具](../tests/fixtures/v0320-1.json.gz)，可重复查询见 [审计脚本](../scripts/audit_v0320_1.mjs)。这是现有许可词典的开发来源核对，不是独立语言专家认证。

### she

底层其实已有 `she:pron` 的“她。”，没有被删除。规范化键把 `she` 与 `She` 聚合为候选；中文 `She:noun` 的畬族/畬语也在核心层。Simple 同时有 she 的名词用法，学习义排序使名词组在前。完整卡小视口先显示族名，代词在下方；PiP 紧凑投影又只显示每组首项，实际出现族名与尊敬用法，普通“她”不可见。这是身份边界与展示优先级共同造成，不是单纯“没有中文”。

现在：检测真实的小写代词记录与独立大写来源共存，将大写词条的族名、地名、尊敬用法收纳至专门义；此类碰撞优先显示有据的小写代词。首字母大写或全大写输入本身不作为专名证据。真实源中精确存在的首字母缩写保持原有保护。没有 she 词头硬编码，也没有删除合法名词义。

来源举例：`zh-she-en-pron-6KVJSewl` → 她；`zh-She-en-noun-210HNiC~` → 畬族；`zh-She-en-noun-YFkmhsZ6` → 畬语；`zh-She-en-pron-i6PbHPGt` → 尊敬大写。带来源 hash 的编纂记录 `…:She:noun:1` 与 `…:she:pron:1` 仍是独立记录。

### beside

现有中文修订 oldid=8437606 在英语发音段后直接列出中文，没有介词标题/词性模板。旧构建如实存为 unknown；因此全部落入补充层。实际回退文本是“未注”，不是两个中文释义。PiP 的固定列宽还使这两个字折行。

现在：沿用已有精确来源审核机制，对该修订的空间义与比较义逐条核查，建立仅影响展示的 prep 关联。核心为“在旁边”，独立保留“与...比较”；原“在旁”“在...身边”“在...之旁”证据归入同一已核对空间展示组。其余未核实条目保持原记录及未知状态，不强制给全部逆向中文推断词性。来源 URL、原中文、POS、tags、record ID 任一漂移，审核都不套用。不是全局按文字猜词性。

原修订、哈希、Simple 原定义与审核边界见 [source-evidence.json](v0320-1/source-evidence.json)。[Oxford](https://www.oxfordlearnersdictionaries.com/definition/american_english/beside) 仅用于小规模核对比较义的介词结构；[Cambridge](https://dictionary.cambridge.org/grammar/british-grammar/beside-or-besides) 仅用于区分 beside/besides。没有导入商业正文、译文、例句或音频。正式中文仍来自已有 CC BY-SA 4.0 修订，署名及原许可保留。

## 2. 修改前后实际结果

| 查询 | 修改前主要展示 | 修改后 |
|---|---|---|
| She / she / SHE | n. 畬族、畬语；pron. 尊敬大写排前 | pron. 她。优先；族名/尊敬大写在专门义 |
| beside / Beside | 无核心义；补充层“未注” | prep. 在旁边；与...比较 |
| besides | prep. 除了...以外；adv. 还有/并且等 | 不变，与 beside 独立 |
| he | 名词组先于代词；混有 He 化学符号 | 代词优先；大写 He 氦保留在专门义 |
| you | 部分大写词条补充义混在普通层 | 大写来源归专门义；原首义不变 |

所有层的原始证据仍能在来源资料查询。没有修改历史收藏或手动释义；自动生成的新收藏摘要使用共享的修复后投影。

## 3. IPA 与警告

beside 的双地区核心 `/bɪˈsaɪd/` 本来就有可靠 en-wikt 来源，两栏仍独立读取，不借另一口音填充。目标词的实际候选未发现 ASCII 冒号或普通撇号。没有改写 ː、ˈ、ɪ、aɪ 或任何音素。

she 原始 UK/RP 为 `/ʃiː/`，US/Canada 来源为 `/ʃi/`，另有澳洲变体及明确 `Northumbria + unstressed` 的 `/ʃə/`。这些原记录见夹具；[当前 Wiktionary](https://en.wiktionary.org/wiki/she) 同样可核对地区与 unstressed 标签。**来源没有把 US `/ʃi/` 标为弱读，本轮不凭缺少长音符就推断弱读，也不把 Northumbria 弱读冒充通用 UK/US。** 没有凑出双地区完整强弱读表；这部分条件标注仍需可靠来源补证。

旧警告只数不同 IPA 字符串，澳洲语音转写、方言、同一词义变体都能触发“当前语境读音未确定”。现在仅在有明确词义/词性或时态条件的来源候选互不兼容，或已有冲突审核标记时触发语境警告。she/beside 不再误报；read、lead、record、present 及原有 past/present 专项仍提示。所有其他候选与来源详情继续可展开，未知条件没有被声明成唯一确定读音。Kokoro 声线、模型、播放、缓存及所有权均未修改；未用 TTS 证明 IPA 正确性，未重新试听或下载模型。

## 4. 实际 PiP 标签 Bug

原 PiP 的词性网格列宽 32px，继承 badge 的左右 14px padding 及 6px margin，导致 `pron.` 高达 80.75px，“未注”42.375px。新增真实浏览器断言先失败，再用一条局部 CSS 去除多余横向占用并禁止缩写断行；修复后 pron./prep. 均为19.1875px，行高19.2px。没有改窗口结构、生命周期、主题或 OCR。

## 5. 回归范围与不变量

- 24个定向查询加冻结500词，合并为516个实际查询。
- 500词中484个有来源记录、16个无来源记录；这只是来源可审计数量，不是语义正确率。
- 516查询的原 DictionaryResult、WordDetails、sourceRecords、semanticAssociations（包括 unresolved）、全部 IPA 候选/地区池与手动文本全部一致。
- 展示层只变化 She/she/SHE、beside/Beside、he、you 共7个查询；非预期变化0。变化详情见 [changes.json](v0320-1/changes.json)。
- 固定500中仅 you 的大写补充来源分层变化，中文首义变化0；she/beside/he 是这轮额外定向样本，不能冒称都在500词中。
- he/her/we/us/they/them/it/I/you、near/next、English/American 及同形异音记录已按真实结果检查，未见本轮引入的原始义项丢失。he 的代词优先由新增失败测试约束。
- **既有缺口：him 当前只有 CC-CEDICT 反向“之”，缺少可靠常用中文核心义。** 未凭英文释义自行翻译写入。she 的“他/伊”等源别译限定、he 的旧名词译义、beside 的“隔着/离开”等未知补充仍需语言核对，未自动删改。

紧凑的前后结果及源/IPA/手动字段指纹：[comparison.json.gz](v0320-1/comparison.json.gz)。500完整原始临时快照留在 `.test-tools/v0320-1`，未重复提交大型数据或个人数据。

## 6. 浏览器与真实截图

使用 Chrome 156.0.8078.48，工具创建的独立 headless BrowserContext；本地 SentenceDock URL 白名单，外网请求0，页面异常0。没有个人 Profile、桌面操作、屏幕捕获或模型下载。原生 Document PiP 确实打开，主页面点词在子文档显示正确结果；收藏后刷新到词库，两词释义与来源句均保留。没有用 fixed 面板冒充原生窗口；本轮未验证实体屏幕置顶/跨应用观感或真实系统共享选择器。

320、390、768、1100、1440宽度：迷你/完整卡都无横向溢出。真实浏览器200%缩放（临时配置，DPR=2、CSS宽720）通过；Tab/Shift+Tab/Escape操作通过。见 [before-browser.json](v0320-1/before-browser.json)、[after-browser.json](v0320-1/after-browser.json)、[flow.json](v0320-1/flow.json)。

| 证据 | 修改前 | 修改后 |
|---|---|---|
| she 390完整卡 | [前](screenshots/v0320-1/before/full-She-390.png) | [后](screenshots/v0320-1/after/full-She-390.png) |
| beside 390完整卡 | [前](screenshots/v0320-1/before/full-beside-390.png) | [后](screenshots/v0320-1/after/full-beside-390.png) |
| beside 1440完整卡 | [前](screenshots/v0320-1/before/full-beside-1440.png) | [后](screenshots/v0320-1/after/full-beside-1440.png) |
| PiP she/词性 | [前](screenshots/v0320-1/before/pip-She-label.png) | [后](screenshots/v0320-1/flow/pip-She.png) |
| 收藏刷新 | — | [词库](screenshots/v0320-1/flow/saved-1100.png) |
| 200% | — | [she](screenshots/v0320-1/flow/She-zoom200.png)、[beside](screenshots/v0320-1/flow/beside-zoom200.png) |

完整五种宽度和迷你卡图片在 `docs/screenshots/v0320-1/`。截图曾暴露 PiP 缩写竖排，已修复再截图；测试脚本的早期选择器/大小写定位失败也已修正，没有把早期失败当成产品成功证据。

## 7. 性能

同一台本机、同一 Chrome、相同静态 HTTP handler、本地原始数据与新构建、无其他本轮浏览器任务并发。每版10个新上下文冷查询、50个热缓存查询。计时包含词典+扩展资料+投影，不是TTS或声学延迟。

| 指标 | 修改前 | 修改后 |
|---|---:|---:|
| 冷 p50 | 73.09ms | 75.13ms |
| 冷 p95 / max（n=10） | 86.55ms | 90.24ms |
| 热 p50 | 1.11ms | 1.19ms |
| 热 p95（n=50） | 2.99ms | 3.12ms |
| 热 max | 3.33ms | 3.38ms |
| 10词后GC存活堆 | 19.93MiB | 19.95MiB |
| 查询窗口主线程≥50ms长任务 | 0 | 0 |

本次冷p95增加约 3.68ms、热p95增加约 0.13ms；没有宣称性能提升或统计显著性。样本较小且机器负载会波动。新增局部分类没有新增缓存或常驻索引。原始数据、查询资源大小未变。原始测量见 [performance.json](v0320-1/performance.json)。

## 8. 工程验证与文件

- 新词卡专项18项；首轮15项中7项按预期失败，修复后通过；额外 he 首位词性及 PiP 标签布局也分别先复现失败。
- 最终 `npm test`：121文件、944项通过、0失败。涵盖已有收藏/复习/备份、OCR/PiP、IPA、语音缓存等回归；不等于重新跑实体设备完整模型基准。存在既有 jsdom `scrollTo` 未实现提示，实际Chrome pageerror为0。
- TypeScript两套配置通过；`npm run build -- --outDir .test-tools/v0320-1-dist`通过，正式生产构建3.06s。为保护仍运行的4173旧临时预览，没有覆盖其dist；本轮隔离验收使用新构建，**既有公网手机预览尚未更新到本补丁**。
- 新增审计/浏览器脚本 `node --check` 与 `git diff --check`通过。
- 原始 public 数据、许可证、IndexedDB schema、个人收藏/复习/笔记、OCR、Kokoro/ONNX、Ollama、主图标和主题修改数0。浏览器仅写独立测试上下文的测试收藏，不碰个人数据库。

运行时：`src/word-presentation.ts`（大小写身份投影）、`src/meaning-policy.ts`（分层与审核POS标签）、`src/meaning-reviews.json`（5条精确来源展示关联）、`src/ipa.ts`（有条件异读判断）、`src/components/AccentPronunciation.tsx`（使用共享判定）、`src/pip.css`（一条词性断行规则）。其余变更仅为18项专项测试、固定真实来源夹具、5个审计/验收脚本、截图和本报告。没有新增依赖。

## 9. 剩余边界

him常用中文缺失未解决；特殊译词和旧源POS疑点未做全库语言审校；通用双口音强弱读表未补造；未声称模型试听/音色或实体系统置顶通过。当前补丁修复的是已复现的 she/beside 学习展示、同类大小写碰撞及词性折行，不是全词库准确性认证。不推送、不部署、不清空学习数据。
