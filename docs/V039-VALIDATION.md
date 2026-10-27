# SentenceDock V0.3.9 — 字幕专项验收

日期：2026-10-27。实际基线 `caff05b2d4641c0cbf794d98e65c915755d89b58`，分支 `ui-hints-wip`，开始时工作区干净。未回退 V037/V038，未更换 AGENTS、依赖、声线、AI、词典或学习数据库。发布元数据与页脚更新为 V0.3.9。

## 1. 结论与准确性边界

**字幕文本状态机已修复可复现问题；真实 OCR 的 I/竖线字形错误尚未解决。** 不把合成文本测试100%冒充真实视频识别100%。本轮没有启用Qwen或云端纠错来猜补单词。

- 112组原创时间序列严格通过：**58/112 → 112/112**。
- 参考完整句恢复：**156/178（87.64%）→178/178（100%）**，分母包含应当允许的远期重现；不代表词汇或所有视频覆盖率。
- 相同真实画面序列最终可见记录 **9→7**；七条参考完整句精确恢复仍为 **5/7**，另两条存在 I 误识/漏识，明确待核对。
- 同五条精确匹配句子的画面变更→新行rAF：p95 **3323→2543ms**。样本仅5条，不是物理屏幕响应或大规模视频统计。
- 完整工程测试 **560项通过、0失败，71个文件**；类型检查与生产构建通过。

## 2. 流水线根因与修复

| 阶段 | 输入/输出、原问题 | 最终处理/失败路径 |
| --- | --- | --- |
| 授权与采集 | 用户主动选择画面；旧任务停止后等待终止时，错误提示可能污染新会话。 | generation/revision双校验保留；错误停止完成后再次核对代次；停止释放轨道、Worker、定时器与临时画布。 |
| ROI/定位 | 每轮定位+裁切双OCR；仅复用旧ROI又会漏掉其外新增第二行。 | 每轮对较宽下半部区域做全像素双签名；只有该区域未变才复用定位，最长6秒复核。画面变化/不可读即重新找位置；手动ROI暂停定位。 |
| OCR | 单Worker串行；约0.5fps常被误认为推理只支持0.5fps。 | 实测单裁切Worker请求约20–40ms，主要是2秒采样/二次确认。像素完全相同可复用文本，但最长4秒重新真实OCR；跨ROI、恢复、新会话均失效。 |
| 规范化 | 旧逻辑无条件删除独立数字行；噪声可变成待收录片段。 | 仅有相邻字幕时间码证据才去掉序号；保留句中数字、缩写、原始raw。孤立字符/短缩写须有语境，否则只保留有界诊断。 |
| 稳定与调度 | 迟到句号被当成相同候选而不再解析；快速确认被定位等待覆盖。 | 同文新标点重新解析缓冲；新文本、有可靠像素签名且OCR API<400ms时只安排一次500ms确认。稳定后常规2秒，不提高OCR并发。 |
| 拼接与边界 | 只因下一片段小写就拼接；可能把不同语句合在一起；Dr.位于帧尾会被切断。 | 优先字面重叠，非重叠仅接受有限开放句法边缘；新的大写句子保守分开，称谓例外。保持Dr./Mr./U.S./小数与紧邻句号边界。仅语法续接而无字面重叠的完整候选标为待核对；无证据的词不生成。 |
| 去重 | 相同identity永久去重；g beside the river残片被独立收录；任意单字符差被模糊去重。 | 仅在同来源/说话者/场景与短时间窗去重；文字截断须有最近父句佐证。模糊只允许有限I/l OCR混淆，保护否定词/数字及read/lead等真实差异；较远重现可再次收录。 |
| 词内边界 | learn- / ing与learn ing / learning等产生重复。 | 只对可逐字符核对的断行屈折后缀、后续连续稳定画面实际提供的完整拼写做有限合并；保留双方证据，不能当作通用拼写/语义纠错。 |
| 展示与人工 | 不完整片段挤入正文，60条淘汰时段落key变化会丢焦点；隐藏片段可能被误当“上句”。 | 完整句优先；片段放在默认收起区。保留段落key与选择；上句操作按实际显示列表。自动暂存/永久收藏明确区分。 |
| 手动与隐私 | 超容量拆句突破60条；诊断原文不按TTL清理；部分过期撤销可丢合句内容。 | 拆句超限安全拒绝，保留编辑；诊断/处理样本跟随30分钟期限；撤销事务整体过期，禁止部分恢复。个人词库/句子本不参与此清理。 |

复用原状态机和全部手动接口；没有第二套OCR、TTS或数据库。自动文本修正不写权威词典、不覆盖手动释义；人工编辑的句子不被后续OCR覆盖。

## 3. 历史案例与文本对照

三帧原始输入：

```text
I never thought we would
meet again.I really wanted to tell you
the truth.
```

文本层最终只有：

```text
I never thought we would meet again.
I really wanted to tell you the truth.
```

| 原问题 | 修复前 | 修复后 |
| --- | --- | --- |
| Children… / g beside the river. | 两条完整记录 | 仅父句，残片证据保留 |
| Small discoveries…静止多帧 | 原样重复基线已能去重；真实裁切变体会增加残片 | 原样仍一条，裁切残片不再进入正文 |
| A sentence / A sentence. | 仅无句号待确认片段 | 原位补实际出现的标点，不凭空生成 |
| 同句25秒后再次出现 | 被永久identity去重漏掉 | 可再次出现 |
| 过期观察回传 | 仍进入历史 | 丢弃并记录原因 |
| A long quiet evening / people are waiting outside. | 强行合成一句 | 前者待确认，后者完整句 |

## 4. 112组质量验收与定义

数据由开发助手编写与复核：10条不同原创句子×10类时序扰动，加12个独立边界案例。不是112段独立影片，不是未见语料认证，也不是真人语义评分。采用完整文本、次序和完整/片段状态的严格参考答案；不用模型自评分或关键词命中。

每组保留时间、raw、规范文本、预期完整句/待确认片段、实际输出及失败原因：[完整可审计对照](V039-QUALITY.json)，[原始修复前](V039-sequences-before.json)、[原始修复后](V039-sequences-after.json)。测试源 `tests/fixtures/subtitle-sequences.ts` / `tests/v039-sequences.test.ts`。

| 指标 | 前→后 |
| --- | --- |
| 严格通过组数 | 58/112 → 112/112 |
| 参考完整句恢复 | 156/178 → 178/178 |
| 漏句 | 22 → 0 |
| 精确重复完整句 | 0 → 0 |
| 词内空格异形导致的重复 | 1 → 0 |
| 不应收录的残片/噪声 | 31 → 0 |
| 错误合并 | 1 → 0 |
| 已正确输入被附加其他词拼改 | 1 → 0（与错误合并交叉计数） |
| 过期观察误收录 | 10 → 0 |
| 词内边界错误 | 2 → 0 |

“残片”包括非预期的参考句截断、迟到标点未更新的旧片段及噪声组额外记录；“误改”仅统计已完整输入的参考句被附加文字，不能推导所有英语语义均正确。新增其他回归覆盖来源/场景、单帧缩写上下文、TTL、原子撤销、焦点、真实词差、ROI外新行、冻结/重启和迟到结果，不纳入112分母。

另有10000帧虚拟时序压力回归（500ms步进约83分钟虚拟时间）：暂存≤60、诊断≤60、计时≤120，TTL后清除。它不是83分钟实体运行。

## 5. 真实画面→ROI→OCR→阅读区

本任务独立临时Chrome **156.0.8078.48**，实际Apple M4、16GiB；只访问 `http://127.0.0.1:4181`。`ocr-benchmark.html`渲染实际App，由自制1280×720 Canvas的 `captureStream(5)`模拟授权来源；真实video、browserCapture、ROI、Tesseract、状态机和React均运行。只有getDisplayMedia来源为本页自有Canvas，不是桌面/视频授权对话框，也未访问用户影视页面。

前后采用相同画面、字号、停留时长与步骤：河边原句/残片、静止字幕、三屏、空画面、快速往返。同一参考期望七条完整句；真实结果：

```text
We preserve the forest.
Children are running beside the river.
Small discoveries make learning enjoyable.
| never thought we would meet again.          ← 待核对：I误识
really wanted to tell you the truth.          ← 待核对：I漏识
We meet again.
A second scene begins.
```

未把竖线强行替换为I，也未补出原识别结果没有的I。真实准确率在此有限集合仍为5/7；本轮主要修复了拼接、冗余与采集响应，字形识别质量仍依赖字体/分辨率/ROI，需要人工校正。

[真实基线](V039-browser-before.json) · [最终实测](V039-browser-after.json) · [统计](V039-PERFORMANCE.json)。基线console的“Estimating resolution…”是Tesseract运行诊断，原记录仍保留；分析中与JS异常区分，不伪称日志没有出现过。

## 6. 性能对照与阶段耗时

| 实际观察指标 | 修复前 | 修复后 |
| --- | --- | --- |
| 有效采样/处理轮次率 | 0.584Hz | 0.658Hz |
| 裁切OCR调用 / 定位OCR调用 | 26 / 26 | 16 / 21 |
| 像素未变复用文本 | 0 | 13 / 29轮 |
| 实际全部OCR请求吞吐 | 1.211/s | 0.868/s |
| 裁切OCR Worker请求，p50/p95/最慢 | 25.89 / 40.01 / 40.22ms | 22.61 / 45.65 / 45.65ms |
| 定位OCR Worker请求，p50/p95/最慢 | 50.59 / 69.31 / 74.66ms | 52.75 / 68.34 / 82.53ms |
| 画面变更→新行rAF，p50/p95/最慢 | 2565.66 / 3322.94 / 3322.94ms（n=5） | 2437.62 / 2542.98 / 2542.98ms（n=5） |
| ≥50ms主线程长任务 | 0 | 0 |
| Chrome进程组RSS峰值 | 1403.6MiB | 1392.2MiB |
| ps CPU p95 / 峰值 | 28.2% / 40.2% | 32.2% / 47.9% |

少做OCR请求不等于吞吐能力下降；表中是实际调用频率，不是每秒最大推理能力。默认约2秒采样对应约0.5Hz，历史0.5fps本身不能证明模型慢。新帧的有限确认探针增加部分采样/主线程签名开销，所以CPU快照并非全部下降，不能宣称无代价提速。延迟n=5仅使用前后同样的五条精确参考句；两个I错误和错误残片不计入这一延迟分母，也不因此隐去其质量失败。

最终阶段样本（毫秒，p50/p95/最慢）：

| 边界 | n | 实测 |
| --- | --- | --- |
| ROI读取/对比度/全像素签名，合计 | 29 | 18.63 / 23.69 / 26.79 |
| 定位 recognize() API 边界 | 29 | 52.56 / 86.53 / 1073.69 |
| 裁切 recognize() API 边界（含复用0） | 29 | 14.61 / 46.54 / 630.69 |
| 采集单轮总耗时 | 29 | 86.67 / 150.12 / 1726.26 |
| 文本规范化 | 28 | 0.00 / 0.01 / 0.09 |
| 历史去重扫描 | 28 | 0.00 / 0.08 / 0.13 |
| 稳定/拼接/分句等其余处理 | 28 | 0.03 / 0.16 / 0.57 |
| 文本处理总CPU边界 | 28 | 0.05 / 0.19 / 0.58 |
| 首次稳定确认等待（墙钟） | 9 | 498.00 / 1495.00 / 1495.00 |
| 观察派发到新行rAF（含React调度） | 7 | 0.66 / 2.18 / 2.18 |

Worker请求耗时是真实Tesseract调用及消息往返，非模拟；不是独立LSTM内核计时。recognize() API边界还含PNG序列化、arrayBuffer与调度，初次出现较高峰值，未将其当作纯推理。定位和裁切API计时与总轮次是嵌套计时，不能相加。文本“其余处理”为扣除规范化、去重后的剩余同步工作。UI指标包含拼接与React调度，不是隔离的React渲染CPU或物理显示延迟。基线未细分这些新诊断边界，缺失值明确为null，不补造数字。

## 7. Kokoro并发与持续运行

原Kokoro q8模型、am_michael/bf_emma、正常速度、原缓存/优先级/取消实现未改。通过已有设置明确启用，在临时context中运行；八个模型URL请求由路由转到**预先已授权且通过原校验的本地文件**，没有联网下载或上传文字。

同四个文本（2词+2句）×两口音，新生成和立即缓存重播；单独/并发各16次，共32次。两个context分别冷初始化模型，内存缓存不共享；同条件但顺序执行、小样本，不能声称统计学无影响。OCR单独与并发使用相同2.5秒原创编号字幕模板；模型下载/设置阶段单列。默认有限后台准备仍启用，真实反映该负载。

| 场景 | 口音声线 | 类型 | n | click→AudioBufferSource.start p50/p95/最慢 | 匹配文本的新推理 |
| --- | --- | --- | --- | --- | --- |
| kokoro-only | am_michael | new | 4 | 2491.96 / 3851.79 / 3851.79ms | 4 |
| kokoro-only | am_michael | memory | 4 | 0.42 / 0.53 / 0.53ms | 0 |
| kokoro-only | bf_emma | new | 4 | 1468.29 / 3610.06 / 3610.06ms | 4 |
| kokoro-only | bf_emma | memory | 4 | 0.37 / 0.41 / 0.41ms | 0 |
| ocr-kokoro | am_michael | new | 4 | 2357.24 / 3867.89 / 3867.89ms | 4 |
| ocr-kokoro | am_michael | memory | 4 | 0.39 / 0.45 / 0.45ms | 0 |
| ocr-kokoro | bf_emma | new | 4 | 1467.95 / 3614.48 / 3614.48ms | 4 |
| ocr-kokoro | bf_emma | memory | 4 | 0.35 / 0.45 / 0.45ms | 0 |

所有缓存重播的匹配新推理为0，实际diagnostic.engine均为Kokoro、fallback=false。32次中每场景首项含冷初始化，不能把其余称为冷启动。**不是点击到听见声音**；未采集麦克风/系统音频，声学样本0。原诊断里的估算首信号也不作为声学测量。没有调用Qwen/Ollama。

| 场景 | 资源样本n | CPU p50/p95/峰值 | RSS p50/p95/峰值 | 裁切OCR请求p50/p95/最慢 |
| --- | --- | --- | --- | --- |
| kokoro-only | 21 | 180.10 / 281.50 / 375.20% | 1828.06 / 1866.36 / 2017.36 MiB | —ms（n=0） |
| ocr-only | 22 | 5.90 / 55.00 / 138.60% | 1396.33 / 1429.11 / 1429.11 MiB | 30.97 / 36.62 / 36.62ms（n=9） |
| ocr-kokoro | 20 | 176.30 / 220.90 / 323.60% | 2246.95 / 2451.48 / 2459.94 MiB | 32.87 / 33.11 / 33.11ms（n=8） |
| long-run | 180 | 4.90 / 172.00 / 204.80% | 2356.33 / 2529.20 / 2543.20 MiB | 31.85 / 34.36 / 34.45ms（n=73） |

[完整资源与点播样本](V039-load.json)。CPU为ps采样窗口值，100%约一核，不是整机占用百分比；RSS多进程相加可重复计共享页，不等于统一内存实际占用。不同Chrome进程/GC仍有误差。新生成TTS等待主要仍是既有推理，缓存播放没有被接入Qwen同步等待；此小样本未观察到明显新增点播等待，但不证明任何负载均无影响。

连续180秒真实OCR累计（含有限后台语音准备）最终60条；Capture profile≤120、文本profile≤120、raw trace≤60；最终页面JS heap约23.5MiB，不含Worker/模型/GPU。长时图像、声学和整机功耗未测试。资源测量使用最终采集路径；随后补充了原子撤销、详情键盘与非重叠续接不确定性标签；采集、OCR调度和发音路径未变，另过560项测试与最终浏览器回归。

## 8. 浏览器、窄屏与PiP

- 原生Document PiP开/关 **30/30次**，最后保持3秒；OCR初始化次数不增加。只是本轮回归，不重设计；headless原生窗口不认证macOS可见置顶、真实视频切换和多小时持续显示。
- 冻结后无额外OCR；恢复复用Worker；5轮启动/停止后轨道结束；模拟NotAllowedError显示明确提示。
- 校正/撤销、收藏、句子本JSON导出/合并、刷新后永久收藏仍在而临时历史清除；原单词收藏/复习/学习JSON/词典与TTS取消由现有全量回归保护。新增片段区Escape返回可见summary，输入法组合期间不取消字幕校正。
- 新内容到来保持旧选择、节点和滚动；旧首行淘汰时焦点不因段落key变化而丢失。A/C共享数据，正文只出现一次。片段默认收纳，仍能展开查看证据并校正/收藏。
- 1440、390、320px无横向溢出，工具宽度约290/274/248px；320触屏、键盘Enter/Escape与动态reduced-motion通过。
- 200%为临时Profile原生缩放：outerWidth1440、innerWidth720、DPR2；无横向溢出。

[最终浏览器回归](V039-regression.json)。测试全部在独立临时Chrome/context中，仅本地页面；没有接管个人Profile、ChatGPT、桌面焦点或系统输入。权限拒绝是测试源注入，不是假装操作过系统屏幕录制授权弹窗。

- 双行与位移另做实际锁定计时（各n=1）：双行 2542ms，向上移动约15.3%画面高度后 3201ms；这是源Canvas变化到已锁定DOM的延迟，不是物理显示。移动样本超过3秒，不能宣称定位始终≤3秒。[原始计时](V039-tracking.json)，[双行预览](screenshots/v039/capture-two-lines.png)、[移动后预览](screenshots/v039/capture-moved.png)。

## 9. 截图

均为实际隔离浏览器原生截图，原创测试画面；完整页面截图中的固定导航位置不代表实体手机屏幕截图。

| 宽度 | 基线 | 最终 |
| --- | --- | --- |
| 1440px | [修改前](screenshots/v039/before-1440.png) | [修改后](screenshots/v039/after-1440.png) · [选句工具](screenshots/v039/selected-1440.png) |
| 390px | [修改前](screenshots/v039/before-390.png) | [修改后](screenshots/v039/after-390.png) · [选句工具](screenshots/v039/selected-390.png) |
| 320px | [修改前](screenshots/v039/before-320.png) | [修改后](screenshots/v039/after-320.png) · [选句工具](screenshots/v039/selected-320.png) |

[200%缩放](screenshots/v039/zoom200.png) · [三分钟累计](screenshots/v039/long-run-1440.png) · [实际测试源图](screenshots/v039/after-source.png)。完整/迷你词卡和文章的V038样式、动效未重做。

## 10. 修改文件及原因

- `src/subtitle-text.ts`：规范化、可证实重叠/残片、缩写边界及保守续接。
- `src/sentence-history.ts`：时序、标点、窗口去重、来源保护、证据/阶段计时、容量/TTL/原子撤销。
- `src/capture.ts`：ROI有效性、重复OCR复用、有限确认调度、异步代次与计时。
- `src/capture-browser.ts`：全像素变化签名，未保存截图。
- `src/components/SentenceHistory.tsx`、`src/subtitle-reading.css`：完整句/片段分层、稳定key、可见上句与字幕范围布局。
- `src/main.tsx`、`src/capture-test.tsx`：加载仅字幕范围样式。
- `src/App.tsx`、`package.json`、`package-lock.json`：仅V0.3.9版本标记；未改变依赖版本或App业务。
- `src/ocr-benchmark.tsx`、`ocr-benchmark.html`、`vite.config.ts`：专用自制画面全链路入口；正常应用不会加载测试源替换逻辑。
- `tests/fixtures/subtitle-sequences.ts`、五个`tests/v039-*.test.*`：112组序列及30个额外回归，原418项保留，合计560。
- 五个浏览器/服务脚本、`summarize_subtitles.py`、本计划/报告/JSON/截图、README版本说明：复跑及审计。

没有修改 `src/speech/`、`src/ai/`、词典、存储schema、文章分词、词卡组件、既有提交历史、AGENTS。没有新依赖或第三方数据/安装脚本。

## 11. 失败保留、复跑与未验证事项

保留首次真实优化失败 [ROI复用错误实测](V039-browser-after-initial.json)，后续通过宽区域签名修复。另保留 [确认调度前实测](V039-browser-after-before-confirmation.json)、[首次本地模型CORS失败](V039-load-initial.json)、[未匹配画面的探索并发](V039-load-unmatched-scenes.json)、[旧确认调度资源](V039-load-before-confirmation.json)、[首次权限注入工具失败](V039-regression-initial.json)。后者是只读属性赋值未生效，改为仅临时测试页defineProperty；没有绕过真实权限。

```sh
npm test
npm run typecheck
npm run build
# 专用回环服务；不启动用户Chrome，不自动安装Playwright或下载模型
python3 scripts/serve_subtitle_benchmark.py
# 另一终端，使用已经存在的Playwright模块绝对路径
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/benchmark_subtitles.mjs after
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_subtitle_regressions.mjs
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/check_subtitle_tracking.mjs
# 需要原来已授权的四个模型文件，缺失则拒绝；不自动取得新模型
SENTENCEDOCK_PLAYWRIGHT=/absolute/path/to/playwright/index.mjs node scripts/benchmark_subtitle_load.mjs
python3 scripts/summarize_subtitles.py
```

基线文件受脚本保护，不可覆盖；文本对照报告可用 `SENTENCEDOCK_SEQUENCE_REPORT=docs/V039-sequences-after.json npm test -- tests/v039-sequences.test.ts` 重建。所有脚本只管理自己创建的临时页面；服务仅GET静态构建和白名单模型文件，不代理字幕/视频、不上传。

尚未证明：真实视频网站/H264播放负载、DRM/黑屏的实体授权流程、不同字体/低分辨率/极快漏帧的全面OCR准确率、浏览器真正后台限速、多小时热稳定/电池、macOS可见PiP置顶、物理首声。有限语法与字形近似不能理解未知说话者或任意句法；不确定时保留片段/候选，用户需校正或手工合段。较长片段的操作槽仍在段落底部，未扩展为V0.3.10跟随/跨窗工具栏。

## 12. 工程交付

最终 `npm test`560/560；`npm run build`成功（含应用与语音两套TypeScript检查、OCR/语音本地资源校验）；`git diff --check`通过。必要的测试代码与原始报告保留。当前分支一个V0.3.9本地提交，最终SHA在交付回复与git log中；不推送、不部署、不清空任何个人数据。
