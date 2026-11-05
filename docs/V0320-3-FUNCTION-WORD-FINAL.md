# V0.3.20.3 高频基础词剩余字段审核

日期：2026-11-05。正式基线 `0ccd98e2e76665f6021ae902d9cc9fd1f1382164`，分支 `ui-hints-wip`，开始工作区干净。最终提交与本报告关联，SHA 见交付回复 / `git log -1`。不推送、不部署。

## 1. 名单与结论

名单直接读取上一轮正式 [报告](V0320-2-FUNCTION-WORD-QUALITY.md) 及 [quality-summary.json](v0320-2/quality-summary.json) 的 `pending`：**him、I、he、we、my、mine、its、them、this**，9个唯一词。没有从其他版本或实验副本推测名单。

本轮是开发助手逐源比较及程序回归，不是独立真人或语言专家认证。结论分三类：

- **I、we**：原始数据足以确认范围，4条精确记录改为有范围的展开义；没有新增中文或更改原词性。
- **he**：旧名词译文对应关系仍不能确认；1条精确记录转入待核对，已有代词和其他名词保留。不能称为已证明“he没有名词用法”。
- **him、my、mine、its、them、this**：指定余项未获得足够新增证据，维持保守状态。加上he，共7词仍有指定字段待核对。

原始词库、音标资源和许可文件0修改。运行时只追加 `meaning-reviews.json` 的5条来源绑定展示规则，没有改动查询/词形/融合算法、组件、OCR、PiP、Kokoro、ONNX或IndexedDB。

[逐词原始来源、POS、IPA、待审字段和固定源哈希](v0320-3/quality-audit.json.gz)；[审核规则原文](v0320-3/reviewed-records.json)；[统计](v0320-3/quality-summary.json)。

## 2. 逐词结果

表内IPA是本轮390px完整卡实际显示的转写，不代表人耳验证，也不把宽式/窄式差别当作错误。来源缩写：EW=English Wiktionary/Kaikki；CMU=CMUdict固定提交，原ARPAbet经过既有经测试转换。详细逐候选源ID与标签见审核JSON。

| 词 | 中文、词性与展示检查 | 实际修改及来源依据 | US / UK显示 | 仍待核对 |
|---|---|---|---|---|
| him | 核心`pron. 他（he 的宾格）`，前轮恢复项仍在 | 无；原`strong form, UK, US`及`weak form, UK, US`可核对代词来源；旧构建给noun复制相同sounds不能独立证明名词弱读 | EW `/ˈhɪm/` / `/ˈhɪm/` | 名词附带弱读的POS适用范围；默认代词强读不受影响 |
| I | 核心`pron. 我`等保留；附带`adj. 一`是不同数值义 | 两个精确来源的英文定义均为`used of a single unit or thing; not two or more`；移到“少见及专门义”，标“数值用法（非代词）”，保留adj，不擅自改为num | EW `[aj]` / `[aɪ]` | 本轮指定数值范围已确认；未声称其他所有I用法均审校通过 |
| he | 已有明确pron译文；旧noun记录重复同一中文，但无独立名词定义对应 | 仅旧记录移至“资料与来源→待核对”，不自动改POS；独立名词、He元素/字母来源等原记录仍保留 | EW `[hi(ː)]` / `[hiː]` | 旧noun中文到底对应何种名词化语义，仍缺证据 |
| we | 我们/咱们等核心保留；阮、咱人原来无范围地混入核心 | 原Chinese translations明确带`Hokkien`；两条移至“闽南语表达”；原排除式/包容式英文语义分别保留，不合并 | EW `/wi/` / `/wiː/` | 本轮指定译词范围已确认；没有将所有地区发音或其他用法作全面认证 |
| my | `det. 我的`保留；没有新发现足以改变中文的证据 | 无；通用`/maɪ/`有stressed/unstressed；另有`/mə/`unstressed及地区变体。`UK, Ottawa Valley`和`Ireland, Liverpool, some speakers`是混合地区/条件说明，不提升为标准UK默认强读 | CMU `/maɪ/` / 暂无音标 | 缺适合当前默认UK栏的明确范围证据，不等于英语不存在英式读音 |
| mine | 我的（东西）、矿山/地雷、开采等独立义保留；语法子说明仍在用法区 | 无；原`/maɪ̯n/`未标地区，`/ˈmaɪ.ɪn/`标Philadelphia，不据此填UK | CMU `/maɪn/` / 暂无音标 | UK来源适用范围 |
| its | 已修正的`det. 它的`保留 | 无；原`/ɪts/`通用，`/ɪʔ.s/`明确Northwestern+US；实际默认仍选择既有通用美音CMU，未删地区变体 | CMU `/ɪts/` / 暂无音标 | UK来源适用范围 |
| them | `pron. 他们/她们/它们`等保留 | 无；原`/ˈðɛm/`有stressed、`/ðəm/`有unstressed；这些标签不自动证明UK地区 | CMU `/ðɛm/` / 暂无音标 | UK来源适用范围 |
| this | `det. 这`和`pron. 这个/这`保留，不与that/these混同 | 无；原`/ðɪs/`未标地区，`/ðəs/`的`centralized kit`不是UK证据 | CMU `/ðɪs/` / 暂无音标 | UK来源适用范围 |

**全部9词：IPA文字变化0、候选地区变化0、强弱读改写0、中文原文改写0、新译义0、新读音0。** 本轮改变的是5条展示分层/待审核规则，不以填满空栏作为完成标准。

## 3. 三项实际展示变化与证据

### I：独立数值义不挤占代词

修改前：核心`pron. 我、俺、我, 俺`，另有`adj. 一`。修改后：代词核心完全保留；数值义仍可在“少见及专门义”查看。

两个来源分别为koreader编译资料及COW/PWN3：

- 编译记录 `910d8fc3bf054f7a36f5db134f0624619711e5b414ebf7de45a3c0e04e98232c:i:adj:1`。
- OMW/PWN3 `sourceSynset=02186338-a`，原`semanticGroup=pwn3:02186338-s`。
- 两者原英文定义一致且明确为数值，不把它解释为第一人称，也不借大小写自动判断为专名。源记录及其未决关系不被展示归组反向改写。

### we：方言范围有直接标签证据

原文URL：`https://kaikki.org/dictionary/English/meaning/w/we/we.jsonl`。

- `阮`：Chinese、Hokkien，英文对应`exclusive we (the speaker and at least one other person, but excluding the person(s) being addressed)`。
- `咱人`：Chinese、Hokkien，英文对应`inclusive we (the speaker and the person(s) being addressed, and possibly others)`。

旧标签映射虽已能把Hokkien译成闽南语，但分类层没有把这两个精确来源收纳为有范围的译词。本轮复用精确审核表，不把所有UK/US地区标签或所有pron译文全局降级，不引入全库排序。

修改前核心：我们；咱们；你我；阮；咱；咱人。修改后核心：我们；咱们；你我；咱；两个Hokkien译词保留在有标签的展开义。既有“君主用语”规则保留。

### he：隔离疑点，不冒充已经查明原始名词含义

旧 `public/dictionary/h.json` 同时有pron和noun，中文均为“他（用于男子，或不清楚性别的人物（但现今通常用he/she））”；这条旧noun记录没有独立sourceRecord或英文sourceSense。

较新固定中文子集的匹配he英语记录明确为pron；运行时还有 `zh-he-en-pron-7CcF6w0Q` 与相同中文相对应。它证明代词用法存在，**不能证明旧noun行必然属于某个名词化义项**。英文Simple/EW确实还有男性指称、游戏、字母等名词用法，不能删去所有noun。

因此只将该旧身份标“旧条目词性待核对”；其中文未改、POS仍是原noun、原记录可查，正确pron未受影响。规则绑定源ID、原POS、原中文、空ID状态及tags/topics；新的独立sourceRecord不自动继承此隔离。旁证pron的ID也不作为允许匹配新noun的替代ID。源文件SHA与较新原始he条目保存在审核台账。

## 4. IPA、强弱读和未知范围

- him的原始pron/noun都附带相同的强弱原注，是旧构建复制风险；本轮维持名词弱读“待核对”，不让它成为名词已确认弱读，也不让默认代词出现无依据读音警报。
- I/he/we的来源标签含General-American、US、UK或Received-Pronunciation；不会因转写相同或不同就凭空制造英美差别。所有原括号、长度符、音素、重音均保持。
- my/mine/its/them/this保留通用或地区IPA证据，未用CMU美音复制填英音。`my`并非原文从未出现UK字样，而是混合地区、条件及默认选择适用范围未完成核实。
- we还收录带“Us.”用法的地区`/wə/`，原来源标Geordie；本轮不把它猜成普通弱读。当前展开异读/语境提示不作为唯一当前句读音已确定的保证。
- 音标文字是词典证据；Kokoro音频是另一系统。本轮不下载模型、不改声线、不测试或声称人耳发音自然度。

## 5. 不变量、500词与用户数据

在正式HEAD冻结的500词外，加入目标及守卫，共 **519个唯一查询**。固定500仍为484有SourceRecords、16无记录；这不是484词语义准确率。

[500词对照](v0320-3/500-comparison.json) 与 [全查询不变量](v0320-3/invariants.json)：

- 固定500：首义、核心层、其他层变化均为0；这500不包含本轮改变的I/he/we。
- 全519：仅I/i、he/HE、we/We的precision变化，其他查询展示完全相同。
- 原DictionaryResult、WordDetails、原来源身份、未决/已确认语义关联、IPA候选与地区、手动释义均保持一致；来源丢失0。
- she/She/SHE、beside/besides、him/whom、English/American、hold/preserve、lead/make/record均有回归守卫；没有恢复实验版全局排序。
- 用户手写原文不经过新转换；没有改schema、个人笔记、收藏、复习记录，也没有清空任何数据库。
- 新收藏使用当前可靠投影，旧用户收藏没有批量重写；测试收藏发生在全新临时浏览器上下文。

## 6. 真实隔离浏览器验收

Chrome 156.0.8078.48，独立headless BrowserContext；200%用本任务临时Profile，仅修改该临时Profile的缩放参数，不连接私人Chrome。只准入本任务本地静态服务，外网请求0、pageerror=0。没有操控个人页面、桌面焦点、屏幕权限或私人音频。

- 320 / 390 / 768 / 1100 / 1440：前后共54次完整卡及对应迷你卡检查。全部9词在390/1440，3个变化词在其余视口检查；无横向溢出。
- 原生Document PiP：全部9词在子文档点词投影与主页面一致；he、We、I在小窗收藏，刷新主页面后保留，来源句各自正确；原生窗口正常关闭。不是fixed元素替代。
- 200%：实际DPR=2、CSS视口720；he/We/I词卡无横向溢出，独立滚动能将首条中文完整滚到固定收藏栏上方；有顶部与滚到释义的两组截图，并检查Tab/Shift+Tab/Escape。
- he待审核中文可在“资料与来源”实际访问，未被删除或伪装成确认释义。
- reduced-motion保持开启；没有改动UI、焦点和动画代码。原生PiP的实体系统置顶观感/跨视频窗口长时间运行未人工验证。

[视觉结果](v0320-3/visual.json)、[PiP/持久化/缩放/待审来源](v0320-3/flow.json)。开发过程中一条脚本正则误把pron.末尾n.识别为名词，已改为读取实际POS元素并重跑全部验收；没有因此改动产品或旧测试。

| 场景 | 修改前 | 修改后 |
|---|---|---|
| we完整卡390 | [前](screenshots/v0320-3/before/full-We-390.png) | [后](screenshots/v0320-3/after/full-We-390.png) |
| we范围实际内容 | [原核心含阮](screenshots/v0320-3/before/We-unscoped-390.png) | [闽南语专门义](screenshots/v0320-3/after/We-scoped-390.png) |
| I完整卡320 | [前](screenshots/v0320-3/before/full-I-320.png) | [后](screenshots/v0320-3/after/full-I-320.png) |
| I数值用法 | — | [展开范围](screenshots/v0320-3/after/I-scoped-390.png) |
| he桌面 | [前](screenshots/v0320-3/before/full-he-1440.png) | [后](screenshots/v0320-3/after/full-he-1440.png) |
| he待审原文 | — | [资料与来源](screenshots/v0320-3/flow/he-pending-source-1100.png) |
| PiP | — | [we](screenshots/v0320-3/flow/pip-We.png)、[him](screenshots/v0320-3/flow/pip-him.png)、[my](screenshots/v0320-3/flow/pip-my.png) |
| 收藏刷新 | — | [刷新后词库](screenshots/v0320-3/flow/saved-1100.png) |
| 200% | — | [I顶部](screenshots/v0320-3/flow/I-zoom200.png)、[I中文可滚到](screenshots/v0320-3/flow/I-zoom200-meaning.png) |

所有截图来自实际本地应用，代表截图已打开复核；源码对照与界面层级没有更换主题或品牌图标。

## 7. 性能

同机、同Chrome、同静态handler、同10个词（9目标词加preserve），其他任务结束后串行运行。每版10个新上下文首次查询，50次同词热查询；测试词典+扩展资料+展示，不是TTS延迟。应用/浏览器缓存初始为空，OS/静态服务缓存未重置，不称为整机冷启动。

| 指标 | 修改前 | 修改后 |
|---|---:|---:|
| 冷p50 (n=10) | 38.42ms | 36.52ms |
| 冷p95/max (n=10) | 79.53ms | 79.73ms |
| 热p50 (n=50) | 0.42ms | 0.44ms |
| 热p95 (n=50) | 1.25ms | 1.19ms |
| 热max (n=50) | 1.69ms | 1.84ms |
| GC后10词存活JS堆 | 18.64MiB | 18.66MiB |
| 查询窗≥50ms主线程长任务 | 0 | 0 |

[机器可读性能](v0320-3/performance.json)。样本小，p95在n=10时即最大值，不宣称统计显著的速度提升。前后结果没有显示明显性能退化；没有新增缓存、解析器或常驻索引。5条审核数据只进入既有延迟加载词典chunk，未扩大原始资源。

## 8. 测试、构建与复现

- 先建立实际失败测试：I数值义混入核心、we方言译词混入核心、he未确认noun混入核心；修复前专项3失败/37通过。未删除或放宽旧测试。
- 最终新增41项，包括9词逐项来源/IPA/手动释义不变量、大小写、源记录漂移、旁证ID隔离、原修复守卫与来源顺序。
- `npm test`：**123文件，1035项通过，0失败**。既有OCR、PiP、语音缓存/取消、收藏/编辑、复习、JSON和持久化测试保留。既有jsdom `Window.scrollTo not implemented`非失败提示仍可见，不能写成单测stderr完全为空。
- `npm run build -- --outDir .test-tools/v0320-3-after-dist`：成功，含`npm run typecheck`的两个TS配置；`git diff --check`通过。
- 只构建独立验收目录，未覆盖仍可能由既有临时手机预览提供的根dist，未重启或关闭该预览/隧道。

复现（在项目根目录；不操作学习数据库）：

```sh
# before只能在上述正式基线且src/public干净时运行，保护已冻结结果
SD_PHASE=before node scripts/audit_v0320_3.mjs
SD_PHASE=after node scripts/audit_v0320_3.mjs
python3 scripts/audit_v0320_3_sources.py
npm test
npm run typecheck
npm run build -- --outDir .test-tools/v0320-3-after-dist
git diff --check
```

源审核脚本只读既有固定源缓存，不联网。缓存不存在时会明确报错；已提交台账保留所需原文、源ID、许可和SHA，不能静默替换为新数据。浏览器脚本复用已安装Playwright，须通过`SENTENCEDOCK_PLAYWRIGHT`提供现有模块路径，使用`.test-tools/v0320-3-ports.json`指向仅绑定本地的前后构建服务；未安装依赖。

## 9. 修改清单、许可与边界

- `src/meaning-reviews.json`：仅追加2条I、2条we、1条he的精确来源规则；其他旧规则不变。
- `tests/v0320-3-function-word-final.test.jsx`、对应gzip固定夹具：真实缺陷及不变量守卫。
- `scripts/audit_v0320_3.mjs`：正式基线保护、519查询前后对照；`audit_v0320_3_sources.py`：9词源证据和500词比较。
- `scripts/check_v0320_3_{visual,flow,performance}.mjs`：隔离浏览器、截图、原生PiP/持久化/缩放及串行性能。
- 本报告、`docs/v0320-3/*`及`docs/screenshots/v0320-3/*`：实际审核/验收证据；无学习数据、模型或私人页面。

没有导入新词典。English/Chinese Wiktionary贡献者及Kaikki固定2026-10快照继续按CC BY-SA 4.0归属、修改说明与适用共享要求；COW/PWN3及编译资料继续遵守WordNet/COW和CC BY-SA原条款；CMU沿用固定提交`74790861f652b15e4ac49015a90074ad62a27690`及原BSD-style声明。见[原来源记录](v0314/SOURCES.md)及[原NOTICE](../public/dictionary/NOTICE.md)，本轮没有修改或删除任何许可文件。

**未解决：**5词默认UK范围、him名词弱读、he旧名词语义身份仍待独立证据；低频/地区用法未作全词条语言认证。没有用AI补写，也不把保留缺失状态说成已全面修好。Qwen/Ollama没有自动调用；TTS实际试听、实体视频OCR/系统置顶不是本轮重新验证的内容，现有自动回归已执行。

提交收尾说明：第一次暂存差异检查发现新验收脚本一处行尾空格，命令未停止而创建了提交；随后仅修正空格并追加本地小提交，不重写历史。最终对正式基线至完整结果重新执行差异检查。此修正不改变应用或测试语义。
