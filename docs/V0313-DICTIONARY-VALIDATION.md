# SentenceDock V0.3.13 中文词典验收（2026-10-29）

## 结论与完成边界

**已交付可运行的多来源离线中文补全和通用查询修复；尚未达到“所有正常英语词都有完整、准确常用义”的全面质量目标。** 不把中文字符串存在率、测试通过率或开发助手审核当成独立真人语义准确率。已知缺义和源端质量问题全部保留，不刷成 100%。

基线：`8f899cd2e8d79bac86c86b954c198f2ee7bef8a0`，分支 `ui-hints-wip`；开始时工作区干净。全部本轮改动增量进行；没有 reset/clean、数据库迁移、个人数据清理、推送或公开部署。提交 SHA 见最终答复/本报告所属 Git commit（文档不能在同一次提交中自包含自己的 SHA）。

## 1. 实际根因与修复

1. **英文词头命中不等于英汉命中**：原 English WordDetails/EWN 很多词只有英文，旧中文源更稀疏。最终统计 A/B 分开，EWN 英文从不当中文。
2. **可选源故障拖垮正常数据**：原补充源 Promise 失败可导致整个查询失败。现在逐源 settled，部分失败保留正常义项；全部不可用仍报错。只读复核又复现损坏词组记录拖垮健康单词，新增红→绿回归，逐词组隔离并提示 `phrase-supplement`。
3. **原始解析漏读/污染**：my 旧页面裸行“我的”无词性标题被遗漏；新解析保留字面中文但不猜 POS。`==英语==` 内旧式 `-pol-`/`-mnc-` 等语言边界导致 on 的“他/路程”等污染；严格停在边界，在自动查询副本按 revision 证据过滤，不动原文件。
4. **源端 POS 自相矛盾**：compound 在名词标题下混列动词、形容词解释，不能盲信。根据标题与分类的矛盾降为待核对，保留源 POS；从其他来源保留明确 n./v./adj.。只有冠词+词+名词不足以排除名词作定语，不再武断选 adj.，所有候选仍在。
5. **大小写、词形与长释义**：修正严格大小写过滤造成的候选遗漏，US/us 保持区分；补源明确声明的形式，保留 better→good/well。异体拼写不冒充过去式/唯一原形。首条过长释义不再导致保存摘要为空；记录仍限 2000 字符，完整数据保留并明确标注摘要。
6. **多来源合并不完整**：原短语按词头只取第一条，丢掉其他来源/POS；现复用同一语义展示核心聚合，一标题保留多个合法义项。相同中文不能桥接合并两个不同 synset/英文定义；coarse 反向词典标签不拼接成一个虚构义项，保留来源记录。
7. **可靠补源参与统一校验**：既有 reliable-v0353 的 14 条合法记录原先在查询结束后追加，绕过词根 POS 过滤。现在作为独立已验证来源接入同一查询流水线，并保留来源信息；主源失败时仍可降级。该源原始文件与释义未改。新增三项回归已实际先失败后通过。
8. **入口/历史混淆**：迷你词卡现在对明确标记为自动词典摘要的旧记录显示当前候选，并可展开旧摘要；手动或旧版未知来源笔记原样优先，未写回历史记录。词库/复习仍展示已保存学习内容，打开词头再查询新词典，不批量重写。

## 2. 来源、许可证、体积

新版本分片含 **99,506 个非空索引键、191,817 个来源/POS 记录、279,628 个来源义项记录**；这些有大量跨源重叠，不能称为同样数量的全新英语词。

- 原有中文/英文 Wiktionary、EWN 与可靠补充源继续使用，原 JSON/gzip/IPA 均不改写。
- Chinese Open WordNet + Princeton WordNet 3.0：精确 synset ID 关联；分别保留 WordNet 许可、原始词项、POS、顺序及真实 Count。
- koreader-dicts en-zh 数据汇编：CC BY-SA 4.0 + 其中 WordNet 许可；只抽显式中文/POS/定义/限定语，不执行工具、不导入媒体/例句/IPA/算法变形。
- CC-CEDICT：固定 GitHub commit/原头日期；数据 CC BY-SA 4.0，MDBG 与贡献者完整署名。只反向完整英文释义单元，另以独立英语词头/动词信息把关；POS 不明确就保留未注。没有子串翻译、拼音冒充 IPA 或机器翻译。
- 两种 Wiktionary 的原缺词与声明父词复查：固定词表、逐 URL/revision/hash、来源失败保留。共 1,325 个英文来源 URL 结果、1,016 个中文 revision 页面记录。两批历史 HTTP429 与后续缺缓存回放记录分开，不能把 4 条记录都称新网络失败。
- ECDICT 顶层 MIT 不足以证明其各第三方数据来源许可，**未集成**。WikDict 数据许可可用但抽样有跨义项错配，**未集成**。COW 一个瞄准角概念错误混入“主角”的别名已按 synset 负向隔离，演员义与原始术语不改。

26 个新增 gzip 分片 **17,516,742 bytes（17.52 MB）**，解压 JSON **167,021,765 bytes**；按首字母同源加载，不塞进主 JS。元数据/许可文件另存。资产缓存 16 个文件、结果缓存 128 条，合并并发、LRU、失败不假缓存成功、结果克隆防调用者污染。无新 npm 依赖，package/lock 仅版本 0.3.13。

完整原始 URL、固定版本、SHA、排除原因、再分发义务及离线构建：[SOURCES](v0313/SOURCES.md)、[manifest](../public/dictionary/v0313-manifest.json)、[许可全文目录](../public/dictionary/licenses-v0313/)、[NOTICE](../public/dictionary/NOTICE.md)。适用数据 CC BY-SA 的共享义务保留；**没有改变整个项目代码许可证**。

## 3. 覆盖率：严格保留分母

| 集合 | 修复前中文 | 修复后中文 | 仍缺 |
| --- | --- | --- | --- |
| FrequencyWords 原始前 3000 token | 1679/3000 (55.97%) | 2919/3000 (97.30%) | 81 |
| FrequencyWords 原始前 10000 token | 4296/10000 (42.96%) | 9276/10000 (92.76%) | 724 |
| NGSL 1.2 官方表 | 1415/2809 (50.37%) | 2803/2809 (99.79%) | 6 |
| NAWL 1.2 官方学术表 | 348/957 (36.36%) | 951/957 (99.37%) | 6 |
| 原常用开发样本 | 139/140 (99.29%) | 140/140 (100.00%) | 0 |
| CET4 开发样本（非整表） | 111/113 (98.23%) | 113/113 (100.00%) | 0 |
| CET6 开发样本（非整表） | 114/116 (98.28%) | 116/116 (100.00%) | 0 |

词频表来自 FrequencyWords 2018 聚合 token 频次（CC BY-SA 4.0），含缩约残片、名字、非词元，未下载影视字幕。NGSL/NAWL 为官方授权表。核心前 3000 有 2985 个符合当前查询格式、前 10000 有 9923 个；**格式支持不等于“有效英语词”**，包含一些合法撇号缩略词的输入限制仍未解决，失败没有从分母删除。

最终全资源联合 **254,901 个去重查询字符串**：包含所有原/补充中文词头、英文 WordDetails、原反向词形、新声明词形、reliable-v0353 与固定测试词表，不是语言学词元计数。

- A 词头命中：229,139 → 253,063（99.28%）。
- B 中文命中：100,829 → 192,853（75.66%）。
- 查询异常：1 → 0（修复原型 constructor 键误当缩写的异常）。

旧版模块通过只读 `git show` 提取，不把当前代码关掉补源冒充旧版。初扫仅词头的口径保存在 `before-initial-summary.json`；最终统一加入全部词形与可靠包装层，**不拿不同分母初扫数字比较**。完整词表及 hash 在 [wordlists](v0313/wordlists.json)，[before](v0313/before-summary.json)、[after](v0313/after-summary.json)；全量逐查询输出 `.jsonl.gz` 同目录。

缺词合集 **732 条**全部在 [remaining-missing](v0313/remaining-missing.json)，逐条保存格式限制、已查原始资源、源端无 Mandarin、未解模板、HTTP/缓存失败等证据与限制，不将失败请求断言为“世界上没有释义”。NGSL 仍缺：nor, primarily, typically, anymore, sake, regardless。NAWL 仍缺：accurately, multi, randomize, sponsorship, statistically, traditionally。whom/nor 等常用词仍在缺词清单，不隐瞒。

中高考、CET4/6、IELTS、TOEFL、GRE **完整可再分发官方词表未核实**，仅报告既有合法开发样本，不能声称全考试体系覆盖。

## 4. 准确性 A–J 与未完成的质量目标

| 项目 | 实际证据 / 限制 |
| --- | --- |
| A/B 查询/中文存在 | 见上表；不是语义准确率 |
| C POS 正确率 | 未获独立真人金标，不能报正确率。54,483 个查询有部分未知 POS，其中 31,210 个只有未知 POS；161,643 个有已标 POS 的中文候选，仍非正确认证 |
| D 主要义正确率 | 未做独立真人全量语义判定；开发助手 100 条初筛见下，不将中文/关键词命中冒充准确 |
| E 常用基本义完整率 | 尚未建立可许可、独立金标，不能报百分比；learn 的“得知/获悉”等仍缺可靠中文，部分 running 形容词用法也未完整补齐 |
| F 词形还原 | 12/12 个固定原形关系用例匹配预期（含 good/well），属于机器规则/词典关系检查，不等于所有句中时态/POS 消歧正确 |
| G 重复标签 | 10,874 个固定审计查询中，旧 10/16,953，新 12,648/117,166（10.79%）为同组标点归一化重复中文标签；有些对应不同英文概念，保守保留，不自动粗暴合并 |
| H 错误合并 | 全量机器检测“同条含多个明确不同 synset”= 0；不能等同全语料语义错误为 0。不同英文/显式记录还有专门回归 |
| I 旧义项保留 | 原有数据文件改写 0；132 个**当前展示表述差异**保存在 apparent-losses.json.gz，涉及大小写、归一化、污染过滤、词性降级、原形参考不再冒充当前义。尚未独立逐项判定，不能声称“失去正确义项=0”或把全部差异说成丢义 |
| J 待核对 | 未知 POS、全部剩余缺词、132 个展示差异、未独立审校的新源均待复核；不能把有来源等同逐条准确 |

100 条固定抽样用浏览器真实查询输出，对照来源英文与可见中文做**开发助手初筛，不是独立真人认证/模型自评分**：[完整逐条说明](v0313/developer-review.json)、[原始输出](v0313/developer-review-input.json)。86 条暂可用候选、9 条排序/语用待复核、2 条 POS 未定、3 条没有中文（含 2 个格式受限残片和合法词 anymore）。这些**不能换算成 86% 语义准确率**。i/he/of/there/positive/transport/division/native/snap 已知首义/语用问题如实保留，避免“全好了”的错误结论。

lead 的罕用动词“用铅包”仍可能靠前，部分大小写同形候选也需更精确分层；本轮没有把未知词频当 0 来强行排序。

15 个指定案例的完整实际来源候选在 [required-cases](v0313/required-cases.json)：English 保留 n./adj.，preserve 保留动词与果酱/保留地等名词，learning 保留名词及 learn 分词关联，running 在明确进行时句中先展示动词候选；minute 的微小形容词与 advance 的提前形容词沿用既有合法可靠补源，并非本轮新增虚构。lead pipe 等名词作定语的歧义不强选 adj.。learn/anymore 等剩余缺口明确显示，不生成填空翻译。

## 5. 界面与学习数据保护

- 词头→双口音/双 IPA→中文→原句/例句→拓展的结构不改。未知 POS/反向补充在已有明确候选时默认收纳，仍可展开，PiP 无返回主页面时也能查看。
- 中文释义统一 16px/400（完整卡、阅读 mini、PiP、词库、复习、短语）；POS 14px，英文/Georgia 和原墨绿米白主题、SD 图标不变。
- 查询统一核心；用户笔记保持繁体原文等输入，旧自动摘要可展开，收藏编辑/掌握状态不会静默批量写入新字典。无 schema 改动、无清库。
- 例句/译文/派生词只用原来真实资料；无新词根、AI 内容或自动翻译。短语单独展示，不用“learn the ropes”替换 learn 的基本义。

## 6. 真实隔离浏览器验收

Chrome **156.0.8078.48**，Node v22.23.2，Apple M4 / 16GiB（本机 sysctl 核实），临时隔离 context/profile。只访问本项目 `127.0.0.1:4186`；没有个人 Chrome、ChatGPT、全局鼠标键盘、私人资料或学习库访问。

- 320 / 390 / 768 / 1100 / 1440px：真实单词点击、mini→完整卡、16px/400 计算样式、无横向溢出。
- Chrome 真 200% 缩放：1440 外窗对应 720 CSS px、DPR=2，无横向溢出；上下滚动与固定收藏操作可用。
- 快速切词、Tab/Shift+Tab/Escape；原生 PiP 内 running→Children、无主窗口抢焦点；收藏词/句后主页面同步，刷新仍在；冻结恢复、停止轨道、重启/受控 Worker 恢复；独立 PiP 3 次开关、父页关闭与不支持 API 的页面内降级。
- 原创本地 B Canvas→真实 Tesseract→原生 PiP→真实词典，无注入翻译。**不是系统共享选择器/DRM 视频/跨 macOS Space 置顶的人工验证**。
- 非 loopback 请求阻断，冷/热查询正常；模拟无外网且本地服务器保留。无 Service Worker，不保证关闭本地服务器后新分片仍能加载。
- 控制台 pageerror = 0。Qwen/Ollama 正常学习请求 = 0。并发测试的模型 URL 仅由路由重定向到既有本地文件，未新下载云端模型/上传内容。

[浏览器结构化结果](V0313-browser.json)、[质量案例与词组标题唯一性](v0313/required-cases.json)。实拍截图：

| 场景 | 截图 |
| --- | --- |
| 桌面 mini/完整卡 | [mini1440](screenshots/v0313/mini-1440.png) / [full1440](screenshots/v0313/full-1440.png) |
| 390px / 320px | [390](screenshots/v0313/full-390.png) / [320](screenshots/v0313/full-320.png) |
| 200% | [缩放](screenshots/v0313/full-zoom200.png) / [滚动](screenshots/v0313/full-zoom200-scrolled.png) |
| learn 完整/展开 | [完整](screenshots/v0313/complete-learn.png) / [展开](screenshots/v0313/complete-learn-expanded.png) |
| 多来源词组 | [learning 词组](screenshots/v0313/full-learning-phrases.png) |
| PiP 实际查词 | [running](screenshots/v0313/pip-running.png) / [快速切词](screenshots/v0313/pip-fast-word.png) |
| 捕获/源测试画面 | [捕获390](screenshots/v0313/capture-390.png) / [自制B页](screenshots/v0313/source-b-front.png) |

开发模式也已启动任务自有 Vite 4187 实测并关闭：服务器实际采用 gzip 编码，另以相同真实分片去掉编码头的本地路由测试 DecompressionStream 分支，二者中文查询通过；没有模拟词条。首次探针读取 CDP 缓存失败、对 Vite 头的假设错误均已纠正，不当应用失败/成功证据。[dev-server.json](v0313/dev-server.json)。

## 7. 查询性能：真实对照，不冒充首声

同一设备/本地服务，前后各 10 个全新 context 禁用 HTTP 缓存冷查询、50 次热查询，词集合相同；前版用原 Git 模块独立构建。方法是本地资源读取+解码+查询+展示模型，不是 JS 调用开销，也不是声音延迟。样本少、背景系统负载未控制，p95 为 nearest-rank。

| 查询阶段 | 修复前 p50/p95/max ms | 修复后 p50/p95/max ms |
| --- | --- | --- |
| 冷（各10） | 54.03 / 89.86 / 89.86 | 78.86 / 176.44 / 176.44 |
| 热缓存（各50） | 0.38 / 0.97 / 1.08 | 0.47 / 1.08 / 1.86 |
| 连续100次（20词混冷/热） | 未测 | 0.32 / 64.60 / 105.39 |

新增数据让冷查询变慢，**没有把它描述成提速**；热缓存仍约毫秒。真实 UI 单词 click→首个中文（含 Playwright 往返，6 样本）p50/p95/max = 108.92 / 204.63 / 204.63 ms。查询场景 JS heap 一次采样 443.0 MiB，未强制 GC，不是准确峰值/泄漏证明。

### 真实 OCR / Kokoro 同时运行

每阶段至少 20 秒，字幕源独立每 650ms 更新（各 30 次变化），自制 1280×720 Canvas，单 Tesseract Worker 与现有 Kokoro 量化模型；不是长期影片/因果性能基准。推理取 Worker 报告的 `inferenceMs`；job/s 不是画面采样 fps 或播放帧率。

| 阶段 | OCR 完成量/区间 | 推理 p50/p95 | Chrome 家族 CPU 平均/最大 | 家族 RSS 最大 |
| --- | --- | --- | --- | --- |
| OCR only | 36/20.02s (1.80 jobs/s) | 35.20/42.23 ms | 41.2/57.9% | 1675 MiB |
| OCR + dictionary | 33/20.02s (1.65 jobs/s) | 35.18/40.57 ms | 31.6/46.7% | 2538 MiB |
| OCR + dictionary + Kokoro | 34/20.01s (1.70 jobs/s) | 39.00/44.72 ms | 171.3/343.2% | 2659 MiB |

CPU 的 100% 约一核；RSS 对共享内存可能重复计数，不能当应用唯一物理内存。各阶段输入节奏相同，但 ROI/稳定帧门控、缓存和发音优先调度都会影响 job 数；这是单次短测，不据此断言因果回归或完全无影响。初始输入节奏受等待语音影响的测量仅归档于 concurrent-initial.json，不作为吞吐对照。四条美/英句子准备耗时 2378–3589ms，voice ID 实际为 af_heart/bf_emma，engine=kokoro；没有修改用户声线。该数包含生成/准备，首次还可能含初始化；不是实际出声延迟。没有麦克风/回环、人耳自然度或首次声学测量，本轮不声称这些通过。

[原始查询测量](v0313/performance.json)、[原始并发/CPU/RSS/OCR/语音状态](v0313/concurrent.json)。没有运行长时内存/全负载 soak，也不能据此证明所有硬件场景无回归。

## 8. 自动测试、复核与修改范围

最终 `npm test`：**98 文件、727/727 通过、0 失败**（基线 690，新 37 项）。`npm run build` 包含两套 TypeScript 检查和正式 Vite 构建，成功；新 Python 脚本 py_compile 通过；`git diff --check` 提交前复核。JSDOM 有已有 scrollTo 未实现警告，实际隔离浏览器 pageerror 为 0。

覆盖保存/查询/删除/复习、JSON 备份与 IndexedDB、词卡/悬浮提示、OCR/PiP、发音缓存/取消、模型准备、Ollama 关闭门控等既有用例。新回归涵盖可选源降级、坏词组、不可变/有界查询缓存、大小写、原型键、真实分片 hash/许可/无虚构 IPA、词形、跨语言与 POS 矛盾、长释义、跨源义项安全、手动记录与旧摘要、完整多来源短语。

已按 React 检查清单检查异步过期保护、memo、字段/键稳定性、原生 details/Tab 和学习记录所有权。另由 **GPT-6.1 Sol / High 只读代码复核**发现一项 P2（坏词组拖垮正常单词），实际复现红→绿，修复后复核确认；最后可靠源整合另经静态复核未发现阻断问题。复核者未运行独立测试；不是独立真人词典语义审校。未安装/执行第三方技能脚本。

主要文件：

- `src/dictionary.ts`、`dictionary-assets.ts`、`dictionary-spelling.ts`：来源隔离、解压、形式/短语、LRU 与查询。
- `word-presentation.ts`、`meaning-ranking.ts`、`word-details.ts`、`chinese.ts`：义项来源、POS/形态/谨慎排序、大小写与展示归一化。
- `MiniWordCard.tsx`、`WordEditor.tsx`、`WordKnowledge.tsx`、`DataSettings.tsx`：同核心数据、手动/旧记录、完整短语与署名说明。
- `word-card.css`、`pip.css`：只改中文相关字号，未改 PiP 架构/主题。
- `public/dictionary/v0313-*`、`licenses-v0313`；原数据不改。`scripts/*v0313*`、`tests/v0313-*`、`tests/fixtures/v0313`：可复现构建/审计/回归。
- `dictionary-benchmark.html`、`src/dictionary-benchmark.ts`、Vite input：专用本地验收页复用原 Canvas 测试，不接入正式导航/第二套 OCR。
- package/lock/App 仅版本及上述词典集成；文档/原始 JSON/截图一起交付。没有改 OCR、TTS/ONNX、Ollama、DB/schema、导航、品牌图标或 AGENTS。

拓展收藏新增来源关联回归：阅读句完整包含词组才关联；否则记录真实词典词组原文、来源标为词典，不把词头本身当例句。浏览器暴露原模型要求非空来源，因而未改 schema/验证规则，也未塞入假句或空值。真实保存/刷新/二次收藏保护已存手动笔记通过，证据 [phrase-save.json](v0313/phrase-save.json)。

## 9. 复验命令与剩余限制

```sh
npm test
npm run build
SD_PHASE=before node scripts/check_v0313_dictionary.mjs
SD_PHASE=after node scripts/check_v0313_dictionary.mjs
node scripts/audit_v0313_retention.mjs
python3 scripts/report_v0313_quality.py
node scripts/prepare_v0313_baseline.mjs
# 使用项目现有 loopback QA 服务 4186，外部已有 Playwright 路径通过环境变量提供；不新增依赖。
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_v0313_browser.mjs
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_v0313_quality_browser.mjs
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_v0313_performance.mjs
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_v0313_concurrent.mjs
```

实际服务是现有 `scripts/serve_v03101_qa.py`，仅本地 dist 与任务自有模型镜像；自动浏览器仅临时 profile，不接管任何个人会话。缺模型镜像/Playwright/原始快照时应报告缺失，不用模拟结果冒充真实模型。原始源重建步骤和许可证见 SOURCES。

**未完成项**：剩余 732 个固定清单缺词（含真实常用词）、部分正常合法缩约格式、common sense/语用/POS 的独立人工金标、132 个表述差异逐项语义判定、全部官方考试整表授权与评估、长期浏览器负载、原生系统共享/跨应用置顶、人耳/声学验证。没有跳过这些限制再宣布全面完成。已有记录、原始 IPA/音频引擎和品牌保持；不推送、不部署。

许可证排版说明：新增 COW/PWN3/CC-CEDICT 声明只去除行尾空白，许可文字、署名与限制完整保留；原始源文件哈希仍指下载原件。
