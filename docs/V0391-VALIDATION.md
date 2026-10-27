# SentenceDock V0.3.9.1 实施与真实验收

日期：2026-10-27。分支 `ui-hints-wip`。实际起点 `edca059d77ed7bf229a65e3a1d4dc9b982d75b62`，开始时工作区干净。本轮仅本地提交，不推送或部署；未覆盖用户修改、清空学习数据库或重写历史。

## 1. 交付结论和证据边界

已修复可复现的 **资源加载失败挂起45秒、错误类别丢失、失效 Worker 无法重建、恢复清理竞态**。有效共享上提供“重试本地识别”，不再要求先重新授权；自动重建限一次，之后明确等待用户操作。

**未证实用户上次真实标签切换故障就是503。** 受控503复现出完全相同的旧提示；正常内部导航未复现失败。无头 Chrome 的标签切换仍报告两个页面 visible，故不能用这项测试证明 macOS 前台/后台节流、系统共享和原生 PiP 置顶行为全部通过。后台计时用独立单元测试及明确标注的 CDP 冻结测试验证。

主要证据：

- [故障修改前](V0391-reproduction-before.json)、[修改后](V0391-reproduction-after.json)、[最终生命周期](V0391-lifecycle.json)。
- [串行旧基线](V0391-browser-before-isolated.json)、[串行新构建](V0391-browser-after-isolated.json)、[性能汇总](V0391-PERFORMANCE.json)。
- [新112组原序列实际输出](V0391-sequences-after.json)、[PiP/备份/触屏](V0391-regression.json)、[阅读/键盘回归](V0391-reading-regression.json)。
- [视觉改造前](V0391-visual-before.json)、[最终视觉](V0391-visual-after.json)、[设计规范与Skills](V0391-DESIGN.md)。

## 2. 已证实根因与修复位置

| 位置 | 已证实问题 | 修复 |
| --- | --- | --- |
| `src/ocr-host.ts:14` | 安装的 Tesseract 7.0.0 在 loadLanguage/initialize 拒绝后吞掉初始化链 catch；原来的空 errorHandler 无法让外部初始化 Promise 结束。模型503后实际等45.164秒。 | errorHandler 与初始化 Promise 竞争，失败立即传回；父层释放整个宿主/嵌套 Worker。正常资源路径、PSM、模型与识别质量设置不变。 |
| `src/ocr.ts:14`、`:37` | 超时、取消、原生 Worker 错误与资源失败均改写为同一“初始化失败或已停止”提示；已关闭对象仍被后续识别调用。 | 资源/Worker/超时/停止/图像错误独立类别；取消保留 AbortError；available() 报告实际失效；故障统一清理全部挂起请求和监听。 |
| `src/ocr.ts:20` | 45秒墙钟无法区分正常隐藏等待。 | 45秒初始化/20秒识别预算仅消耗前台可见时间，返回后继续剩余预算；另有3分钟绝对上限，后台停滞明确报告，禁止无限假性加载。没有仅延长45秒。 |
| `src/capture.ts:143`、`:151`、`:345` | 三次重试仍复用同一个失效 Worker，最终关闭整个共享。 | 同一授权流上串行重建一次；失败保留明确重试入口和停止共享。generation/revision 保留；恢复清理后再次核对代次，旧 Promise 不得覆盖新会话。 |
| `src/capture.ts:138`、`:141` | 原来只观察 ended；无法区分共享源暂时 mute 与权限真正结束。 | mute 暂停调度，unmute 保留同一 Worker 恢复；failed 状态不被 mute/unmute 覆盖。ended 释放轨道并提示用户重新授权，不自动 getDisplayMedia。 |
| `src/components/CaptureStudio.tsx:72` | 没有返回页面的状态检查入口。 | visibilitychange/pageshow 检查有效轨道/Worker；仅 pagehide 或真正卸载停止。内部导航仍维持既有挂载和状态共享；监听对称清理。 |
| `src/ocr.ts:47`、`src/ocr-host.ts:26` | 真实基线出现主页面 Canvas.toBlob 等待约0.6–1秒；Worker自身API仅约20–50ms。 | RGBA ArrayBuffer 转移到宿主，OffscreenCanvas在 Worker 无损编码PNG；定位直接用原裁切尺寸，删除为获取尺寸而进行的第二次图片解码。保留不支持OffscreenCanvas时的原PNG后备。 |

初始化/就绪/识别中/暂停/失败/恢复中/停止为独立轻量状态，不重建采集架构。诊断只增加阶段名与时长，不在普通日志记录画面或学习内容。资源 HEAD 实测：worker.min.js、实际选择的 relaxed-SIMD WASM JS 均200/text/javascript；eng.traineddata.gz 为200/application/gzip，构建时英文模型校验通过。

## 3. OCR 可靠性验收

最终独立生命周期脚本实际完成：

- **20次启动/停止**：每次全部轨道 ended；点击到就绪 p50 415ms / p95 418ms / 最慢419ms（含点击、video attach、初始化与界面出现）。
- 20次新 Worker 初始化 API：p50 **104.75ms** / p95 **107.09ms** / 最慢108.11ms。浏览器进程/新上下文冷启动不等于清空操作系统文件缓存。
- 已加载 Worker 的冻结→恢复5次：点击到新OCR observation p50 **98ms** / p95 **130ms**，初始化次数不增加；不是物理屏幕显示延迟。
- 初始化时跨阅读/词库/采集导航、识别时8轮内部导航：共享同一 Worker，未重复申请权限。
- 两个本地测试标签页来回5次：无错误；**visibility一直visible，不能认证真实后台节流**。
- CDP frozen→active 2.5秒：无新 Worker、无错误；属于受控生命周期模拟。
- 宿主终止后自动恢复；模型503失败后，在原有效共享上手动恢复，不增加共享授权次数。
- 初始化中停止/重新开始：迟到错误不污染新会话。
- 受控 NotAllowedError 后刷新，再由按钮主动重新开始：正常；未验证真实系统选择器。
- 单元测试另覆盖 mute/unmute、ended、旧清理迟到、重复重试合并、取消中重建、隐藏60秒后剩余前台预算与3分钟上限。

错误确认对照：旧版模型503 **45,164ms** 后显示统一45秒错误并停止轨道；新版两次确认分别约 **214ms、424ms**（独立小样本，含UI等待），明确资源错误且保留流，用户可点击重试。

PiP 原生API在隔离无头 Chrome **30次打开/关闭通过**，子文档存在、共享同一个 OCR Worker，最后一次保持约3秒。此结果不等于实体Mac桌面持续置顶/跨应用可见性认证，仍保留人工验收。

## 4. 性能对照：不把局部改善冒充整体极速

使用真实Chrome156/Tesseract7，1280×720原创Canvas、同样字号/场景/2秒调度。基线经 `git show` 只读变换重建到 `.test-tools/v0391/baseline-dist`，临时4183仅服务该目录；新构建使用4181。两次浏览器**串行**运行，未切换工作区或还原代码。全部分位数为nearest-rank。

| 指标 | 旧基线 | V0391 | 分母/含义 |
| --- | ---: | ---: | --- |
| 画面变更→新行rAF p50 / p95 | 2462 / 2526ms | 2046 / 2510ms | 每轮5句精确匹配；不是物理屏幕响应 |
| 第一条测试字幕可见 | 2526ms | 916ms | 各1次，不代表所有冷启动 |
| 识别循环 p50 / p95 / 最慢 | 87 / 146 / 1720ms | 88 / 139 / 141ms | 各29个采样，含裁切、定位和识别，复用帧也计入 |
| 单次裁切Worker API p50 / p95 | 24.80 / 50.28ms | 27.21 / 42.58ms | 各16次真实识别；包括传递/解码/推理，不是纯WASM内核 |
| 采样频率 / 全OCR吞吐 | 0.658 / 0.868Hz | 0.658 / 0.868Hz | 全OCR含定位；没有简单缩短计时器 |
| 文本规范/拼接/去重合计 p95 | 0.190ms | 0.190ms | 各28条处理样本，原算法不变 |
| 稳定等待 p50 / p95 | 499 / 1495ms | 493 / 502ms | 各9次，取决于采样与画面相位 |
| 分发→新行rAF p95 | 1.41ms | 1.03ms | 各7行，含React调度，不是独立渲染CPU |
| CPU p50 / p95 | 7.3 / 45.4% | 6.0 / 42.2% | 各43次1Hz进程树采样，100%=约一个核心 |
| Chrome进程树RSS p95 / 最多 | 1371 / 1379MiB | 1422 / 1431MiB | 共享页可能重复计数，不是整机统一内存 |
| 主线程>50ms longtask | 0 | 0 | 此短测试窗口内，不能推断任意网页 |

**结论：消除了实测的秒级编码长尾，端到端p95几乎不变，不能宣称整体显著提速。** 内存有约50MiB的过程RSS增加，未宣称内存降低。端到端仍由常规采样与必要的稳定确认支配；后续若要继续改善，应测试基于真实帧变化的有界调度，而不是盲目提高定时器频率或取消稳定判断。

另保留最初独立会话复现时的 before/after 原始JSON；基线期间有另一个隔离功能验收会话，不把它们当最终公平CPU对照。最初识别循环p95 1061→146ms仅为诊断线索，上表才是串行对照。

Worker新增阶段诊断分开记录像素读取/转移、PNG编码、Tesseract调用；初始化记录核心加载、核心初始化、语言数据与API初始化。具体p50/p95见 PERFORMANCE JSON。`inferenceMs`实际包含参数设置、PNG读取与Tesseract往返，不伪称纯识别内核耗时。应用无多任务OCR排队；单Worker串行、有背压，不另报未测的内核队列等待。

## 5. 字幕质量与长时间/Kokoro并发

- 原112组时间序列逐项重新执行：**112/112，178/178参考完整句**。原输入、时间戳、预期文本和待确认内容逐字段核对未改变。重复句、残片误收录、错合并、过期结果、无依据补词均0（仅指该合成集）。
- 同样真实OCR七条参考句：**5/7保持不变**。三屏路径仍出现 `| never...` 和缺开头 `I`；未无依据补词。文字级测试100%不能冒充真实识别100%。
- Kokoro真实本地量化模型与已有 `am_michael`/`bf_emma` 测试声线，32次点播，未修改用户配置/引擎/音色逻辑。四个已有授权模型文件仅由本地4181提供；8个模型路由均为本地重定向，无外网字节或上传。
- 单独Kokoro vs OCR并发：新音频点击→AudioBufferSource.start p50 **2439→2363ms** / p95 **3831→3886ms**（各8条）；缓存p95 **0.55→0.43ms**（各8条），缓存点播新增推理0。**这些是JS/播放器调度，不是声学首声；本轮没有麦克风或系统录音，也未用人耳认证音色。**
- OCR单独与并发调用吞吐约 **0.409 / 0.386Hz**；实际裁切Worker p95 **39.56 / 35.14ms**。变化小且样本少，不声称并发零影响或性能胜利。
- 并发进程树RSS最多约 **2527MiB**、CPU p95 **268%**。100%约一个CPU核心，不能与16GB统一内存直接作百分比；存在模型预生成负载，未冒充全机峰值。
- 3分钟连续字幕测试结束：临时记录60、OCR profile120、原文trace60、文本profile120；最终JS heap约19.8MiB。未观察到无界历史增长；**3分钟不足以证明长达数小时的稳定性**。期间有短暂构建工作，长测CPU不作为严格独占基准。
- 正常流程外联/Ollama/Qwen请求0，应用错误0；Tesseract的 `Estimating resolution` 只作原生诊断，单独记录，不假装应用异常。

## 6. 界面与交互

保留V038版式、词卡并列/底部布局、收藏固定区、原生字体、焦点、快速切换与减动。

- 阅读去掉大文章外框、句子叠底和工具条框；短文无强制巨大空卡，长句行长随原查词列稳定保持。
- 词性为轻量文字，中文列表清楚；“选用”为有下划线/hover/focus的真实按钮，保持候选保存和手动释义。
- 双口音紧凑排列，原IPA、异读警告与两个独立发音入口不删减；来源句开放排版。
- 字幕摘录保留完整句优先、暂存数量、待核对收起区与原始证据；去掉冗余整块底色。未修改拼接、去重或人工撤销。
- 修复窄屏短暂保存提示挡住固定收藏按钮：有底部词卡/迷你层时提示移至顶部，仍可见；真实 elementFromPoint 命中先失败、修复后通过。
- 320 / 390 / 768 / 1100 / 1440px：文章、完整卡、迷你学习卡、字幕摘录、采集均截图并验证无横向溢出。原生200%：outer1440 / CSS720 / DPR2，无溢出。移动设备为Chrome模拟，非实体手机认证。
- V038实际交互回归：选句后后续句子位移0；开词卡正文宽度/文档位置不变；固定保存按钮随内部滚动位置不变；快速关/开反向无重复层；Tab/Shift+Tab/Escape焦点正确；动态reduced-motion无位移动画；触屏可点词、迷你→完整卡；已保存手动义、词库搜索、复习答案隐藏与阅读位置保持通过。
- OCR回归另验证冻结/恢复、多行/位置变化、校正/撤销、主动摘句、JSON句子本导出/合并、刷新永久记录保留而临时历史清空。只在临时Context生成测试数据，未清空个人IndexedDB。

### 前后真实截图

| 页面 | V039 | V0391 |
| --- | --- | --- |
| 桌面阅读 | [前](screenshots/v0391/before-reader-1440.png) | [后](screenshots/v0391/after-reader-1440.png) |
| interesting完整词卡 | [前](screenshots/v0391/before-card-1440.png) | [后](screenshots/v0391/after-card-1440.png) |
| 390px阅读 | [前](screenshots/v0391/before-reader-390.png) | [后](screenshots/v0391/after-reader-390.png) |
| 320px词卡 | [前](screenshots/v0391/before-card-320.png) | [后](screenshots/v0391/after-card-320.png) |
| 迷你学习卡 | [前](screenshots/v0391/before-mini-390.png) | [后](screenshots/v0391/after-mini-390.png) |
| 字幕摘录 | [前](screenshots/v0391/before-excerpts-320.png) | [后](screenshots/v0391/after-excerpts-320.png) |
| 字幕采集 | [前](screenshots/v0391/before-capture-1440.png) | [后](screenshots/v0391/after-capture-1440.png) |
| 原生200% | [前](screenshots/v0391/before-zoom200-720.png) | [后](screenshots/v0391/after-zoom200-720.png) |

其余768/1100等全部在 `screenshots/v0391/`，文件名为 `before|after-页面-宽度.png`。截图均来自真实应用与原创文字/画面，无设计稿替代。

## 7. 修改文件与保护边界

生产代码仅：`src/ocr-errors.ts`（安全错误类别）、`src/ocr.ts`（宿主/预算/像素传递）、`src/ocr-host.ts`（可靠初始化/编码/阶段时长）、`src/capture.ts`（串行恢复/轨道生命周期）、`src/components/CaptureStudio.tsx`（状态/重试/返回检查）、`src/experience.css`与`src/subtitle-reading.css`（去框化/窄屏反馈），以及`src/App.tsx`和package/lock的**版本号**。

验收：`src/ocr-benchmark.tsx`仅独立测试入口扩展；新增四个 `tests/v0391-*`文件。旧capture fixture仅修正为真正的ended监听，旧112组测试只允许写独立V0391报告、保留全部断言和原样本。三个现有浏览器脚本增加明确受限的V0391报告标签，避免覆盖历史记录；新增生命周期/视觉/阅读检查、基线只读重建和汇总脚本。README、设计/计划/本报告、JSON与截图为证据。

未修改：AGENTS、生产依赖版本、Kokoro/ONNX/TTS缓存及取消实现、Qwen/Ollama、正式词典/IPA、数据库schema、句子库、文章分词、V039文本算法、原始许可与既有提交。未新建模型、抓取字幕/歌词/商业词典、录音或上传数据。

## 8. 自动化与复跑

最终 `npm test`：**580通过、0失败，75文件**（560旧测试全部保留，新增20项）；`npm run typecheck`由build执行通过；`npm run build`通过，本地Tesseract/英文模型及锁定语音资源校验通过。普通失败均修复后复测，未降低质量断言。

所有浏览器脚本只访问本项目loopback地址。先启动本任务专用服务（不占用用户5173）：

```sh
npm run build
python3 scripts/serve_subtitle_benchmark.py
# 另一个项目终端，Playwright为本机既有运行时；没有安装依赖
export SENTENCEDOCK_PLAYWRIGHT=/Users/liuqinan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs
export SENTENCEDOCK_REPORT_TAG=V0391
node scripts/check_v0391_lifecycle.mjs
node scripts/check_v0391_visual.mjs after
node scripts/check_v0391_reading.mjs
node scripts/check_subtitle_regressions.mjs
node scripts/benchmark_subtitles.mjs after
node scripts/benchmark_subtitle_load.mjs
SENTENCEDOCK_SEQUENCE_REPORT=docs/V0391-sequences-after.json npm test
python3 scripts/summarize_v0391.py
```

并发脚本必须已有 `.test-tools/models` 四个授权本地文件；缺少即停止，不下载。`benchmark_v0391_baseline.mjs`仅在忽略的任务临时目录重建指定基线，启动4183服务后可复现另存的串行对照，不覆盖before报告。

## 9. 剩余限制与人工步骤

1. 精确确认用户之前那一次切换故障，需要在实体Mac Chrome复测真实getDisplayMedia、真实hidden状态、最小化/睡眠恢复及系统权限。已有相同错误提示的503根因证据，不声称它就是用户原事件的唯一原因。
2. I→竖线/漏I仍存在，真实七条5/7；没有利用AI猜补。
3. 总体字幕展示p95仍约2.5秒，正常采样与稳定确认主导；没有为漂亮指标破坏字幕质量或制造更多Worker。
4. Headless PiP30次不能认证macOS原生窗口长时置顶；回环声学延迟未测，没有录制私人音频。
5. 3分钟长测、单机少量性能样本不能保证数小时所有影视/字体/DRM场景；没有绕过共享授权或保护。

人工复测：在Mac Chrome打开本地应用→字幕学习→主动共享自制字幕测试标签页；初始化和识别时分别切到源页再返回，检查继续读句；冻结/恢复、停止/重启并确认状态；点击独立PiP并切回视频观察；若资源加载出错，保持授权流点击“重试本地识别”；最后停止共享确认系统共享指示结束。不要以后台自动重新申请权限作为恢复方式。

最终提交SHA由交付回复提供，本报告与代码、原始测量和截图同一提交；没有推送或公开部署。
